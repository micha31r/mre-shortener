// Shows the light or dark mode of the device. The home page and the admin page show the one
// that was chosen in the settings.
const darkMode = matchMedia("(prefers-color-scheme: dark)");

function showTheme() {
  const isOwnPage = ["/", "/admin"].includes(location.pathname);
  const chosen = isOwnPage ? localStorage.getItem("heroui-theme") : null;
  const isChosen = chosen === "light" || chosen === "dark";
  const theme = isChosen ? chosen : darkMode.matches ? "dark" : "light";
  document.documentElement.className = theme;
  document.documentElement.dataset.theme = theme;

  // Safari ignores a dark mode rule inside an SVG icon, so there are two files.
  document.getElementById("icon").href = darkMode.matches ? "/logo_white.svg" : "/logo_black.svg";
}

showTheme();
darkMode.addEventListener("change", showTheme);
