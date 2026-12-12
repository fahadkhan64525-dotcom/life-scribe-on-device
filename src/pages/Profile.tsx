import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus, LogOut, Mail, Settings, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface ProfileFields {
  displayName: string;
  bio: string;
  location: string;
}

const emptyProfile: ProfileFields = { displayName: "", bio: "", location: "" };
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [profile, setProfile] = useState<ProfileFields>(emptyProfile);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [localPhotoUrl, setLocalPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedPhoto) {
      setLocalPhotoUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedPhoto);
    setLocalPhotoUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedPhoto]);

  useEffect(() => {
    let active = true;

    const loadAccount = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!active) return;

        if (authError || !user) {
          navigate("/login", { replace: true });
          return;
        }

        setUserId(user.id);
        setEmail(user.email ?? "");

        const { data, error } = await supabase
          .from("profiles")
          .select("display_name, photo_path, bio, location")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) throw error;
        if (!active) return;

        if (data) {
          setProfile({
            displayName: data.display_name,
            bio: data.bio,
            location: data.location,
          });
          setPhotoPath(data.photo_path);

          if (data.photo_path) {
            const { data: signedPhoto, error: signedPhotoError } = await supabase.storage
              .from("profile-photos")
              .createSignedUrl(data.photo_path, 3600);
            if (!signedPhotoError && active) setPhotoUrl(signedPhoto.signedUrl);
          }
        }
      } catch {
        if (active) {
          toastRef.current({
            title: "Profile unavailable",
            description: "Your profile details could not be loaded. Please try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadAccount();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleProfileChange = (field: keyof ProfileFields, value: string) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const handlePhotoSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!Object.prototype.hasOwnProperty.call(PHOTO_EXTENSIONS, file.type)) {
      toast({ title: "Unsupported photo", description: "Choose a JPEG, PNG, or WebP image.", variant: "destructive" });
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      toast({ title: "Photo is too large", description: "Choose an image smaller than 5 MB.", variant: "destructive" });
      return;
    }

    setSelectedPhoto(file);
    setRemovePhoto(false);
  };

  const handleRemovePhoto = () => {
    setSelectedPhoto(null);
    setPhotoUrl(null);
    setRemovePhoto(Boolean(photoPath));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId) return;

    setIsSaving(true);
    let uploadedPath: string | null = null;
    const previousPhotoPath = photoPath;
    let nextPhotoPath = removePhoto ? null : photoPath;

    try {
      if (selectedPhoto) {
        const extension = PHOTO_EXTENSIONS[selectedPhoto.type];
        uploadedPath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("profile-photos")
          .upload(uploadedPath, selectedPhoto, { contentType: selectedPhoto.type, cacheControl: "3600" });
        if (uploadError) throw uploadError;
        nextPhotoPath = uploadedPath;
      }

      const { error } = await supabase.from("profiles").upsert({
        user_id: userId,
        display_name: profile.displayName.trim(),
        photo_path: nextPhotoPath,
        bio: profile.bio.trim(),
        location: profile.location.trim(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (error) throw error;

      let photoCleanupFailed = false;
      if (previousPhotoPath && previousPhotoPath !== nextPhotoPath) {
        const { error: cleanupError } = await supabase.storage
          .from("profile-photos")
          .remove([previousPhotoPath]);
        photoCleanupFailed = Boolean(cleanupError);
      }

      setProfile((current) => ({
        displayName: current.displayName.trim(),
        bio: current.bio.trim(),
        location: current.location.trim(),
      }));
      setPhotoPath(nextPhotoPath);
      setSelectedPhoto(null);
      setRemovePhoto(false);

      if (nextPhotoPath) {
        const { data: signedPhoto, error: signedPhotoError } = await supabase.storage
          .from("profile-photos")
          .createSignedUrl(nextPhotoPath, 3600);
        setPhotoUrl(signedPhotoError ? null : signedPhoto.signedUrl);
      } else {
        setPhotoUrl(null);
      }

      toast({
        title: "Profile saved",
        description: photoCleanupFailed
          ? "Your profile was updated, but an older photo could not be removed."
          : "Your profile details have been updated.",
      });
    } catch (error) {
      if (uploadedPath) {
        await supabase.storage.from("profile-photos").remove([uploadedPath]);
      }
      toast({
        title: "Could not save profile",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Opening your profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="pointer-events-none absolute inset-0 paper-texture opacity-20" />
        <div className="relative">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => navigate("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Journal
            </Button>
            <Button variant="outline" onClick={() => navigate("/settings")}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
          </div>

          <div className="mb-7">
            <p className="mb-2 text-sm font-medium uppercase text-primary">Whispers of Time</p>
            <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">Your profile</h1>
            <p className="mt-2 text-muted-foreground">Your account details, kept private to you.</p>
          </div>

          <form onSubmit={handleSave}>
            <Card className="border-journal-accent/40 bg-card/90 shadow-paper">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display">
                <UserRound className="h-5 w-5 text-primary" />
                Personal details
              </CardTitle>
              <CardDescription>Details visible only to you</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
                <Avatar className="h-20 w-20 border border-journal-accent/40">
                  <AvatarImage src={localPhotoUrl ?? photoUrl ?? undefined} alt="Your profile photo" />
                  <AvatarFallback className="font-display text-xl text-primary">
                    {profile.displayName.trim().slice(0, 1).toUpperCase() || email.slice(0, 1).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start gap-2">
                  <div>
                    <p className="font-medium text-foreground">Profile photo</p>
                    <p className="text-sm text-muted-foreground">JPEG, PNG, or WebP · up to 5 MB</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={handlePhotoSelection}
                      aria-label="Choose profile photo"
                    />
                    <Button type="button" variant="outline" onClick={() => photoInputRef.current?.click()}>
                      <ImagePlus className="mr-2 h-4 w-4" />
                      Choose photo
                    </Button>
                    {(photoPath || selectedPhoto) && (
                      <Button type="button" variant="ghost" onClick={handleRemovePhoto}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-display-name">Display name</Label>
                  <Input
                    id="profile-display-name"
                    value={profile.displayName}
                    onChange={(event) => handleProfileChange("displayName", event.target.value)}
                    autoComplete="name"
                    placeholder="How your name appears"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-location">Location</Label>
                  <Input
                    id="profile-location"
                    value={profile.location}
                    onChange={(event) => handleProfileChange("location", event.target.value)}
                    autoComplete="address-level2"
                    placeholder="City or region"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-bio">Short bio</Label>
                <Textarea
                  id="profile-bio"
                  value={profile.bio}
                  onChange={(event) => handleProfileChange("bio", event.target.value)}
                  rows={4}
                  placeholder="A little about you"
                />
              </div>

              <div className="space-y-2 border-t border-border pt-5">
                <Label htmlFor="profile-email">Email address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="profile-email" value={email} readOnly className="bg-muted/40 pl-10" />
                </div>
                <p className="text-xs text-muted-foreground">Your email is managed through your sign-in account.</p>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => navigate("/")}>Cancel</Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving…" : "Save profile"}
                </Button>
              </div>
            </CardContent>
            </Card>
          </form>

          <div className="mt-6 flex justify-end">
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;