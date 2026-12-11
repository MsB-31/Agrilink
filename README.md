# 🌱 AgriLink

### Agricultural Marketplace Platform Connecting Farmers, Buyers, and Transporters.

AgriLink is a digital platform designed to connect farmers, buyers, and transporters through a unified agricultural marketplace. Its purpose is to simplify agricultural trade, facilitate product distribution, and improve collaboration between the different stakeholders in the agricultural supply chain.

## 🎯 Project Objectives

- Connect farmers directly with potential buyers.
- Make agricultural products easier to discover and purchase.
- Facilitate transportation and delivery coordination.
- Improve communication between farmers, buyers, and transporters.
- Provide a centralized digital environment for agricultural transactions.

## 👥 Main Users

| User | Description |
|---|---|
| Farmers | Publish agricultural products, manage listings, and receive orders. |
| Buyers | Browse products, contact farmers, and place orders. |
| Transporters | Offer transportation services and manage delivery requests. |
| Administrators | Monitor and manage platform activities. |

## 🛠️ Technologies

The frontend is developed using:

- **React** – User interface development.
- **TypeScript** – Static typing and maintainable code.
- **Tailwind CSS** – Utility-first styling.
- **Vite** – Development server and build tool.
- **React Router** – Application navigation.
- **Lucide React** – Interface icons.

## 📁 Project Structure

```text
agrilink-frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── package-lock.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

*The structure may evolve as development progresses.*

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/MsB-31/Agrilink.git
```

### 2. Navigate to the project directory

```bash
cd Agrilink
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

## 🤝 Team Collaboration

AgriLink is developed collaboratively by a team of three students.

To maintain code quality and avoid conflicts, the project follows a branch-based Git workflow.

### Branching Strategy

| Branch | Purpose |
|---|---|
| `main` | Stable and reviewed code. |
| `feature/*` | New features and improvements. |
| `fix/*` | Bug fixes. |

### Contribution Workflow

1. Clone the repository.
2. Create a dedicated branch for your task.
3. Implement your changes.
4. Test your code.
5. Commit your changes with a descriptive message.
6. Push your branch to GitHub.
7. Open a Pull Request targeting `main`.
8. Wait for code review and approval before merging.

### Example

```bash
git checkout main
git pull origin main

git checkout -b feature/my-feature

git add .
git commit -m "Add: my new feature"

git push -u origin feature/my-feature
```

**Important:** Do not push directly to `main`. All contributions should be reviewed before integration.

## 🎨 Design Principles

AgriLink follows a consistent visual identity focused on:

- Simplicity and usability.
- Responsive interfaces for desktop and mobile.
- Consistent typography and spacing.
- Clear navigation.
- Accessibility and usability across devices.

## 🔐 Security

- Never commit API keys, passwords, tokens, or database credentials.
- Keep environment variables in local `.env` files.
- Do not upload sensitive personal information.
- Use `.gitignore` to exclude local configuration and generated files.

## 🚧 Project Status

**Status: Active Development**

The frontend is under development. Features, interfaces, and architecture may evolve as the project progresses.

## 👨‍💻 Contributors

Developed by a collaborative team of three engineering students.

## 📄 License

No open-source license has been selected yet. All rights are reserved by the project authors unless otherwise stated.