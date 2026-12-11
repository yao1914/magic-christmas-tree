# 🎄 Magic Interactive Christmas Tree

A fully interactive 3D Christmas Tree application built with React, Three.js, and AI-powered hand tracking. Decorate your tree with memories and control it with magic hand gestures!

## ✨ Features

*   **Interactive 3D Scene**: A beautiful, glowing 3D tree with snow, stars, and dynamic lighting.
*   **Photo Decorations**: Upload your own photos, which are automatically framed and placed on the tree without overlapping.
*   **Secret Letter**: Write a heartwarming message hidden inside a festive Red & Gold envelope on the tree.
*   **AI Hand Gestures**: Control the camera without touching the screen using MediaPipe technology.
*   **Share by Link or QR Code**: Sign in with Google, save your tree, and get a link + QR code. Friends see only the finished tree (view-only, no sign-in needed). Turn the link off any time.
*   **My Trees**: All your saved trees in one place; reopen, keep decorating, share, or delete.
*   **Magic Export**: Download your entire tree (with all photos and letters) as a single HTML file.

## 👋 Hand Gesture Controls

Tap **Magic Gestures** to turn on your camera (it stays off until you do, and the video never leaves your device), then:

| Gesture | Action |
| :--- | :--- |
| **👋 Wave Hand (Left/Right)** | Spin the tree around |
| **👆 Lift Hand (Up/Down)** | Move the camera height |
| **👌 Pinch Fingers** | Zoom In and Out |
| **✌️ Peace Sign** | Open the Secret Letter |

## 🛠️ Tech Stack

*   **Frontend**: React, TypeScript, Vite
*   **3D Engine**: Three.js, React Three Fiber, Drei
*   **AI/CV**: MediaPipe Hands
*   **State Management**: Zustand
*   **Export Engine**: Custom Data-Island architecture for standalone HTML generation

## ☁️ Backend setup (Supabase)

1.  Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor.
2.  Enable the **Google** provider (Authentication → Sign In / Providers) with a Google OAuth web client whose redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`.
3.  Copy `.env.example` to `.env.local` and fill in the project URL and publishable key. Set `VITE_PUBLIC_SITE_URL` to the deployed address so share links made on localhost work for others.
4.  In Supabase → Authentication → URL Configuration, add your local and deployed addresses to **Redirect URLs**.

## 🚀 Getting Started

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Run Locally**:
    ```bash
    npm run dev
    ```
3.  **Build**:
    ```bash
    npm run build
    ```

## 🎁 How to Export

1.  Decorate your tree with photos and a letter.
2.  Click the **"Download Interactive Tree"** button.
3.  You will get a timestamped `.html` file.
4.  Open this file in any browser, anywhere—no internet required!

---
*Created with ❤️ for the Holidays.*
