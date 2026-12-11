/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      agri: { green: "#1F6F43", light: "#E8F3EC", ink: "#153629",
        muted: "#52665B", line: "#CFDDD3", paper: "#F7F9F6", amber: "#F4A62A" }
    },
    fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
    boxShadow: { soft: "0 10px 30px rgba(21,54,41,.06)" }
  }},
  plugins: []
};