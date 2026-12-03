# RSVP delivery + section switches (what changed)

## 1. Section on/off (all templates)
* Every editor step now has an **Included / Hidden** switch (top-right of the step header).
* Hidden steps are skipped by Back/Next, shown dimmed in the left rail, and the counter adapts ("Step 5 of 9").
* Essential steps cannot be hidden (first step, steps holding required fields such as names/date, Closing & Music).
* The data is kept when a section is hidden, so switching it on again restores the text.
* Steps that already had their own "Show ... section" toggle use that same switch (no duplicate checkbox).
* Other steps store the hidden sections in `data._off` (e.g. `["#journey"]`); `inv-platform.js -> applySkips()` hides them in the preview and on the published page, so no template edits are needed.

## 2. Where RSVPs go
Every template with an RSVP step now shows two new fields (added automatically by `inv-platform.js`):
* **Get RSVPs on WhatsApp** (`rsvpWhatsapp`): the guest gets an "Also send on WhatsApp" button that opens a chat with the host (10-digit numbers get +91). Implemented in `engagement-invite-2` and `royal-ivory`. Other templates get the field but still need the same button (copy `waUrl` from `templates/engagement-invite-2/script.js`).
* **Get RSVPs by email** (`rsvpEmail`): every reply is e-mailed to the host.
* Every reply is also always saved in Firestore (`View RSVPs` + CSV in the publish sheet).

### Enable the RSVP e-mail (one-time, about 3 minutes)
1. EmailJS -> Email Templates -> Create New Template.
2. To Email: `{{to_email}}`   Subject: `New RSVP from {{guest_name}} - {{invitation_title}}`
3. Body can use: `{{guest_name}} {{guest_attendance}} {{guest_count}} {{guest_phone}} {{guest_email}} {{guest_message}} {{invitation_link}}`
4. Put the template id in `js/inv-config.js -> emailjs.rsvpTemplateId`.
Until this is filled, e-mails are skipped silently (replies are still saved).

Note: the host's WhatsApp number/email are stored in the invitation data, so anyone who views the page source can read them. For a fully hidden address, send the e-mail from a server instead.

## 3. Other fixes
* engagement-invite-2: scratch card and countdown are now fluid (no overflow at phone width); duplicate "Scratch to reveal the date" line removed.
* Editor: step title no longer clipped; footer has a soft edge and extra scroll space so the last field is not half-hidden.
* royal-ivory: default RSVP deadline was "30 November 2026" (already past), now empty.
* Cache version bumped to `?v=20261202a` in create-invitation.html and invitation.html.

## 4. Update 3 Dec 2026
* **Where replies are stored:** Firebase Firestore, `premiumInvitations/{invitationId}/rsvps`. The creator opens them from the publish sheet -> **View guest replies** (with CSV download). If the host entered a reply e-mail, a copy is e-mailed too (needs the EmailJS template id).
* **WhatsApp:** after a reply is saved, the invitation page opens WhatsApp with the reply pre-filled for the host's number (field "Get replies on WhatsApp"). The guest only taps Send (WhatsApp does not allow sending without a tap). If the browser blocks the pop-up, a green "Send your reply on WhatsApp" button appears. Fully automatic sending needs the WhatsApp Business API and a server.
* **Reception hide:** royal-ivory Ceremony and Reception shared one switch (`#details`); they now have their own (`#ceremony-card`, `#reception-card`). Hidden sections are re-applied for the first 4 s after load and if the template re-renders.
* **Label:** "RSVP" is now **Join Us?** on invitations and in the editor (old saved invitations show it too). Internal names (`rsvp`, `inv:rsvp`, database fields) are unchanged.
* `vercel.json` added and templates made path-safe.

## 5. Owner contact + reply flow (3 Dec 2026, later)
* In the "Join Us?" step the owner must enter **WhatsApp number** (disclaimer: must be active on WhatsApp, guests see it) and **email**. Both are required when the step is switched on; Publish is blocked otherwise.
* The extra "Also send on WhatsApp" buttons were removed from the templates. When a guest submits, the reply is saved, then `invitation.html` opens WhatsApp to the owner with a generic message ("Hello! I'm <name>. I have replied to your invitation. Reply / Guests / Phone / Message").
* Button text is "Send Reply" in every template.
