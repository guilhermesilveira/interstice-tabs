const timeoutInput = document.getElementById("timeout");
const saveButton = document.getElementById("save");

// Save all options
async function saveOptions(event) {
  const timeout = parseInt(timeoutInput.value);

  chrome.storage.sync.set({ timeout });
  console.log("saved " + timeout);
}

// Add a button to the page for each supplied color
function constructOptions() {
  chrome.storage.sync.get("timeout", (data) => {
    const currentTimeout = data.timeout;
    timeoutInput.value = currentTimeout;
  });
  saveButton.addEventListener("click", saveOptions);
}

// Initialize
constructOptions();
