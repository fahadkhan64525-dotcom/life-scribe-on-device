# Private user profile

## What will change
- Add a profile page that signed-in users can open from the journal, view, and update.
- Show the account email as read-only and let each person edit the profile details they select.
- Save profile details to a private per-user record; other accounts cannot read or change them.
- Keep the existing journal, sign-in flow, and single default theme unchanged.

## Technical details
- Add a `/profile` page with an authentication check and responsive form.
- Store profile fields in a `public.profiles` table keyed by `user_id`, with authenticated-owner RLS and explicit grants.
- Add a profile shortcut to the existing journal header; use the existing design tokens and controls.
- Run the relevant checks and verify the signed-in profile save/read flow.

Profile fields will follow the user's selection: display name, profile photo, short bio, and/or location.
