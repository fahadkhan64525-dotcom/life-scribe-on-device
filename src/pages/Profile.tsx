import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, Mail, Settings, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

const Profile = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadAccount = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active) return;

      if (error || !user) {
        navigate("/login", { replace: true });
        return;
      }

      setEmail(user.email ?? "");
      setIsLoading(false);
    };

    void loadAccount();
    return () => {
      active = false;
    };
  }, [navigate]);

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

          <Card className="border-journal-accent/40 bg-card/90 shadow-paper">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display">
                <UserRound className="h-5 w-5 text-primary" />
                Account
              </CardTitle>
              <CardDescription>Your sign-in details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <label htmlFor="profile-email" className="text-sm font-medium">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="profile-email"
                    value={email}
                    readOnly
                    className="flex h-11 w-full rounded-md border border-input bg-muted/40 py-2 pl-10 pr-3 text-sm text-foreground"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Your email is managed through your sign-in account.</p>
              </div>
            </CardContent>
          </Card>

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