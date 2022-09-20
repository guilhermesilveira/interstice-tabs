async function openOrigin() {
  chrome.tabs.create({
    url: 'https://www.guilhermesilveira.org/main/interstice'
  });
}

async function openOptions() {
  chrome.tabs.create({
    url: 'options.html'
  });
}

const openButton = document.getElementById("open");
openButton.addEventListener("click", openOrigin);

const optionsButton = document.getElementById("options");
optionsButton.addEventListener("click", openOptions);

const stateDiv = document.getElementById("state");

async function getState() {
  const data = await chrome.storage.local.get("tabs");
  
  const currentState = data.tabs;
  if(currentState === undefined) {
    stateDiv.innerHTML = "No state so far. Please wait.";
    return;
  }

  let content = "";
  let k = 0;
  for(const w in currentState) {
    k += 1;
    content += `<h2>Window ${k}</h2><ul>`;
    for(const tabId in currentState[w]) {
      try {
        const t = (await chrome.tabs.get(parseInt(tabId)));
        const tabTitle = t.title;
        const ellapsed = currentState[w][tabId];
        if(ellapsed == -1 || ellapsed == 0) {
          content += `<li>Recently activated: ${tabTitle}</li>`;
        } else {
          content += `<li>${ellapsed} min: ${tabTitle}</li>`;
        }
      } catch (e) {
        // ignore this tab
      }
    }
    content += "</ul>";
  }
  stateDiv.innerHTML = content;

}

getState();