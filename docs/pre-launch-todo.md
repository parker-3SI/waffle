Hey! I’m getting close to launching my MVP for the Waffle app. Here's what’s already designed and scoped: home screen, join group flow, prompt picker, create group, post waffle flow, watch waffles, section-based comments, invite flow, login screen, and full branding.

Below is what still needs to be built or scoped. Please use this to guide what you’re working on or ask if you need more detail on anything:

---

🔧 Remaining Scope for MVP:

1. **Invite Friends Integration** (scoped)
   - Generate unique deep link per group
   - Share via native phone share (text, DM)
   - If user doesn’t have the app, redirect to App Store / Play Store
   - After download, link should open back into the group preview

2. **Group Settings Screen**
   - Edit group name
   - Change Waffle Day
   - Adjust prompt mode or selected prompts
   - View or remove members
   - Toggle between public/private
   - Copy invite link

3. **Profile / Account Page**
   - User display name
   - Groups joined
   - Contact sync toggle
   - Notification preferences (optional)

4. **Notification System**
   - Weekly Waffle Day reminders
   - Notify when someone in the group posts
   - Push + in-app support
   - Optional: toggle notifications per group

5. **Backend Data Wiring**
   - Firestore or equivalent for:
     - Users
     - Groups
     - Prompts
     - Videos
     - Comments
     - Likes
   - Support deep linking via dynamic URLs

6. **Deep Link + App Store Routing**
   - Invite link redirects to store if app not installed
   - Resume into app + prefill group join after install

7. **Optional: First-Time Onboarding**
   - Simple intro screen or carousel for new users

---

Let me know what you need from me to keep pushing this forward. I can provide UI mockups, scopes, or update files in `/docs/` as needed.
