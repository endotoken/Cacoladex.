# CacolaDex

CacolaDex is a token discovery and market-tracking website. It uses GitHub Pages for hosting and Supabase for token submissions, administrator authentication, and visitor statistics.

## 1. Set up Supabase

1. Create a free account at [supabase.com](https://supabase.com), then create a new project.
2. Open `setup.sql` and replace `YOUR_EMAIL@example.com` with the email address you will use for the administrator account.
3. In your Supabase project, open **SQL Editor**, paste the complete contents of `setup.sql`, and click **Run**.
4. Open **Authentication → Users → Add user**. Create the administrator using the same email address and a strong password. Enable **Auto Confirm User** if that option is shown.
5. Open **Authentication → Sign In / Providers** and turn off **Allow new users to sign up** after creating the administrator account.
6. Open your project settings and find the API details. Copy the **Project URL** and the **anon/public** or **publishable** key into `config.js`:

   ```js
   window.CONFIG = {
     SUPABASE_URL: "YOUR_SUPABASE_PROJECT_URL",
     SUPABASE_ANON_KEY: "YOUR_SUPABASE_PUBLIC_OR_ANON_KEY"
   };
   ```

   **Security:** Never put a `service_role` key or a secret key in this website or any public repository. Only use the public/anon or publishable key.

## 2. Upload the website to GitHub Pages

1. Sign in at [github.com](https://github.com) and create a **Public** repository named `cacoladex`.
2. Extract the ZIP archive on your device.
3. Open the extracted `cacoladex` folder and upload all website files inside it to the **root** of your GitHub repository. The files should include `index.html`, `style.css`, `app.js`, `common.js`, `config.js`, `admin.html`, `admin.js`, `setup.sql`, and `README.md`.
4. Commit the uploaded files.
5. In the repository, open **Settings → Pages**.
6. Under **Build and deployment**, choose **Deploy from a branch**. Select branch `main` and folder `/ (root)`, then save.
7. After GitHub finishes publishing, your website address will be:

   `https://YOUR_GITHUB_USERNAME.github.io/cacoladex/`

   Your administrator page will be:

   `https://YOUR_GITHUB_USERNAME.github.io/cacoladex/admin.html`

## 3. Administrator access

Sign in on the administrator page using the email and password created in Supabase. Review token submissions and approve only tokens you have checked. Approved tokens can appear publicly on the website.

## Notes and limitations

- Visitor counts are estimates. A browser is treated as a visitor identifier, so the figures do not necessarily represent unique people.
- Check token addresses, websites, and social links carefully before approving a submission. Malicious or misleading tokens may be submitted.
- Supabase free projects have usage limits and may be paused after a period of inactivity, depending on the current plan rules.
- GitHub Pages hosts the static website; Supabase provides the database and authentication services.
- The project should be tested after configuration. Live market data and third-party API availability depend on the external services used by the website.
