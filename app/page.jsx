import EngineScene from "../components/Engine3D/EngineScene";

export const metadata = {
  title: "JARVIS X5 | 3D Diagnostic Localization",
  description:
    "Interactive BMW X5 diagnostic system with 3D engine component visualization and vehicle localization.",
};

export default function HomePage() {
  return <EngineScene />;
}
