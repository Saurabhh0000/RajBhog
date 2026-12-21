import { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        gutter={10}
        containerStyle={{
          top: 86,
          right: 16,
          left: 16,
          zIndex: 999999,
        }}
        toastOptions={{
          duration: 3800,
          className: "rb-hot-toast",
          style: {
            background: "rgba(255, 252, 247, 0.98)",
            color: "#1F0E13",
            border: "1px solid rgba(139, 30, 63, 0.14)",
            borderRadius: "16px",
            padding: "12px 16px",
            fontSize: "13.5px",
            fontWeight: "600",
            fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
            boxShadow:
              "0 14px 36px rgba(31, 6, 15, 0.14), 0 3px 10px rgba(31, 6, 15, 0.06)",
            backdropFilter: "blur(12px)",
            maxWidth: "380px",
            lineHeight: "1.45",
          },
          success: {
            iconTheme: {
              primary: "#15803D",
              secondary: "#ECFDF3",
            },
            style: {
              borderLeft: "4px solid #15803D",
            },
          },
          error: {
            iconTheme: {
              primary: "#9F1239",
              secondary: "#FFF1F2",
            },
            style: {
              borderLeft: "4px solid #9F1239",
            },
          },
          loading: {
            iconTheme: {
              primary: "#C18514",
              secondary: "#FEF5D8",
            },
            style: {
              borderLeft: "4px solid #C18514",
            },
          },
        }}
      />
      <AppRoutes />
    </>
  );
}
