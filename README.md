# 🎄 Magic Interactive Christmas Tree

A fully interactive 3D Christmas Tree application built with React, Three.js, and AI-powered hand tracking. Decorate your tree with memories and control it with magic hand gestures!

## ✨ Features

*   **Interactive 3D Scene**: A beautiful, glowing 3D tree with snow, stars, and dynamic lighting.
*   **Photo Decorations**: Upload your own photos, which are automatically framed and placed on the tree without overlapping.
*   **Secret Letter**: Write a heartwarming message hidden inside a festive Red & Gold envelope on the tree.
*   **AI Hand Gestures**: Control the camera without touching the screen using MediaPipe technology.
*   **Magic Export**: Download your entire tree (with all photos and letters) as a **single, offline-capable HTML file**. Share it with anyone!

## 👋 Hand Gesture Controls

Enable your camera to use these magical interactions:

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
