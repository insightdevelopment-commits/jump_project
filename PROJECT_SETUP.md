# Jump Project Setup Instructions

This document provides instructions for setting up and running the Jump project locally.

## 1. Prerequisites
- **Node.js** (v18 or newer recommended)
- **npm** (comes with Node.js)
- **Expo Go** application installed on your physical mobile device (iOS/Android), or an Android/iOS emulator installed on your computer.

## 2. Installation
To install all necessary dependencies for the project, run the following command in the project root directory:

```bash
npm install
```

*(Note: The project uses React Native within the Expo framework).*

## 3. Running the App
Once the dependencies are installed, you can start the Expo development server:

```bash
npx expo start
```

This will launch the Expo Developer menu in your terminal and browser. From there, you can:
- **Run on a physical device**: Scan the QR code using the Expo Go app.
- **Run on an emulator**: Press `a` for Android Emulator or `i` for iOS Simulator.
- **Run on the web**: Press `w`.

## 4. Backend (Supabase) Setup
The project uses **Supabase** for its backend auth and database.

### Current Configuration
The application is currently pre-configured to connect to a specific Supabase instance. The connection details (URL and Anon Key) are located in:
`src/services/supabaseClient.js`

You do not need to set up any `.env` files for the app to work out of the box with the current database.

### Setting Up a New Database Instance
If you need to set up a completely new Supabase project or reset your current one, you will need to execute the SQL migrations provided in the root directory.

Run these SQL scripts in the **SQL Editor** of your Supabase dashboard to create the necessary tables and triggers:
1. `supabase_setup.sql` - Main schema setup (start with this)
2. `supabase_tasks.sql`
3. `supabase_employer_profiles.sql`
4. `supabase_task_submissions.sql`
5. `supabase_data_hub.sql`
6. `supabase_fix_trigger.sql` (to apply any necessary trigger fixes)

After setting up your new database, replace the `supabaseUrl` and `supabaseAnonKey` in `src/services/supabaseClient.js` with your new project's credentials.
