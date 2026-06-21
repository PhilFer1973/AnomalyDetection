/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#162033",
        muted: "#5B677D",
        ledger: "#3B6CFF",
        control: "#5B6CFF",
        cyan: "#3FD3E8",
        violet: "#A35CFF",
        lilac: "#C78DFF",
        mint: "#5ED7B7",
        caution: "#F5B84E",
        coral: "#FF7A73"
      }
    }
  },
  plugins: []
};
