# CacolaDex

## A. Supabase (database, kyauta)
1. Jeka supabase.com, ka bude account, sannan **New project**.
2. Bude `setup.sql`, ka canza `YOUR_EMAIL@example.com` zuwa email dinka.
3. A Supabase: **SQL Editor** > manna dukkan `setup.sql` > **Run**.
4. **Authentication > Users > Add user**: saka wannan email din da password mai karfi, ka zabi **Auto Confirm User**.
5. **Authentication > Sign In / Providers**: kashe "Allow new users to sign up".
6. Daga **Project Settings** (API / API Keys), kwafi **Project URL** da **anon / publishable key**, ka saka su a `config.js`.
   KADA ka taba saka `service_role` ko `secret` key a ko ina cikin website.

## B. GitHub Pages
1. github.com > **New repository** (Public), suna `cacoladex`.
2. **Add file > Upload files**: saka dukkan fayilolin (a cire su daga zip tukuna) > **Commit**.
3. **Settings > Pages > Deploy from a branch > main > Save**.
4. Shafi: `https://USERNAME.github.io/cacoladex/`
   Admin: `https://USERNAME.github.io/cacoladex/admin.html`

## Abin lura
- Adadin "visitors" kiyasi ne: kowane browser ana kirga shi a matsayin mutum daya.
- Ka bincika kowane token sosai kafin Approve, domin akwai tokens na damfara.
- Supabase na kyauta yana iya dakatar da project idan ya dade ba a amfani da shi.
