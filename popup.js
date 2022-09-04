async function openOrigin() {
  chrome.tabs.create({
    url: 'https://www.guilhermesilveira.org/main/interstice'
  });
}

const openButton = document.getElementById("open");
openButton.addEventListener("click", openOrigin);
