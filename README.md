# Every Soul Has a Song

An embeddable listening room for niggunim, with a password-protected page for editing it.

- `/` is the public page
- `/admin` is where you edit it

## Put it online

1. **GitHub.** Create a new repository and upload everything in this folder, including the files that start with a dot. Leave out `node_modules` if you have one.
2. **Vercel.** Choose Add New → Project and import the repository. Under Environment Variables, add `ADMIN_PASSWORD` with a long password, then deploy.
3. **Storage.** In the project's Storage tab, create a **Blob** store with these two settings:
   - Access: **Public**. Visitors' browsers play the recordings directly from it.
   - **Add a read-write token env var to this connection**: ticked. Uploads don't work without it.
4. **Redeploy** from the Deployments tab, so the site picks up the new token.
5. Open `/admin` on your site's address, sign in, and start editing.

## Put it on your website

At the bottom of `/admin`, press **Copy the code** and paste it into an HTML or embed block on your site. Do this from your live address, not a preview or `localhost`, because the code contains the address you are on.

The code has two parts: the frame, and a short script that resizes the frame as melodies open and close. Some website builders remove scripts or put embeds inside a frame of their own. If yours does, the listening room still works, but it scrolls inside a fixed height. Change `height:900px` to suit.

## Before you share it

- The seven recordings are **placeholder tones**, not the niggunim. Replace each one in `/admin`.
- The stories and tags are **drafts**. Please check them, especially anything about origins.
- Two rows link to example YouTube videos that belong to other channels. Keep, change or clear them.
- Bottom links are hidden until you add some.

## Run it on your own computer

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD in it
npm run dev
```

With no Blob token, edits and uploads are saved in a local `.data` folder.

## Good to know

- Every save is a new file in the Blob store under `site-content/`, and the newest one is used. The last 20 are kept, so to undo a save, delete the newest file and redeploy.
- Changing `ADMIN_PASSWORD` and redeploying signs everyone out.
- Replaced recordings and images stay in the Blob store until you delete them there.
- Anything in a Public Blob store can be opened by anyone who has its address.
