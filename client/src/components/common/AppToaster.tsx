import { Toaster } from "react-hot-toast";

export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={12}
      containerStyle={{ top: 20, right: 20 }}
      toastOptions={{
        duration: 2800,
        success: {
          style: {
            background: "#ffffff",
            color: "#166534",
            border: "1px solid #bbf7d0",
            borderRadius: "12px",
            padding: "12px 16px",
            fontSize: "14px",
            fontWeight: "500",
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          },
          iconTheme: { primary: "#16a34a", secondary: "#ffffff" },
        },
        error: {
          style: {
            background: "#ffffff",
            color: "#991b1b",
            border: "1px solid #fecaca",
            borderRadius: "12px",
            padding: "12px 16px",
            fontSize: "14px",
            fontWeight: "500",
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          },
          iconTheme: { primary: "#dc2626", secondary: "#ffffff" },
        },
      }}
    />
  );
}
