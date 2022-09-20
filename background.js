const DELTA_CHECK = 5;

async function getTimeout() {
  const r = await chrome.storage.sync.get("timeout");
  return r.timeout;
}

function getIntersection(setA, setB) {
  const intersection = new Set(
    [...setA].filter(element => setB.has(element))
  );
  return intersection;
}

class Tabs {

  constructor() {
    this.tabs = {};
    this.intersticed = new Set();
    this.lastRun = new Date().getTime();
    this.status = "active";
  }

  async saveTabs() {
    chrome.storage.local.set({ tabs : this.tabs });
    console.log("saved tabs");
  }

  // notifies of a tab being activated
  activated(windowId, tabId) {
    // console.log("activating " + tabId);
    this.findWindow(windowId)[tabId] = -1;
    this.saveTabs();
  }

  // finds a window in my windows
  findWindow(windowId) {
    if(!(windowId in this.tabs)) {
      this.tabs[windowId] = {};
    }
    return this.tabs[windowId];
  }

  exists(windowId, tabId) {
    const w = this.findWindow(windowId);
    return tabId in w;
  }

  async parse(tabs) {

    const timeout = await getTimeout();
    console.log("loaded timeout=" + timeout);

    const currentWindows = new Set();
    const currentTabs = new Set();
    for(const tab of tabs) {
      currentWindows.add("" + tab.windowId);
      currentTabs.add("" + tab.id);
    }

    // removing windows and tabs that were closed earlier
    for(const w in this.tabs) {
      // if the window does not exist, remove
      if(!currentWindows.has(w)) {
        delete this.tabs[w];
        continue;
      }
      // if the tab does not exist, remove
      for(const tab in this.tabs[w]) {
        if(!currentTabs.has(tab)) {
          delete this.tabs[w][tab];
        }
      }
    }

    this.intersticed = getIntersection(this.intersticed, currentTabs);
    // console.log("Intersticed: ", this.intersticed, currentTabs);

    for(const tab of tabs) {
      if(this.intersticed.has("" + tab.id)) {
        // console.log("already intesrticed " + tab.id);
        // TODO: if already intersticed but you do something, should remove from list of intersticed
        continue;
      }

      // ignore the current tab
      const currentTab = (await getCurrentTab());
      if(currentTab!==undefined && tab.id == currentTab.id) {
        continue;
      }

      if(!this.exists(tab.windowId, tab.id)) {
        // if it does not exist, activate it for the first time
        this.activated(tab.windowId, tab.id);
      } else {

        // user not using the computer
        if(this.status != "active") {
          continue;
        }

        let last = this.findWindow(tab.windowId)[tab.id];
        if(last == -1) {
          // has been activated since last pass
          last = 0;
        } else {
          last += DELTA_CHECK;
        }
        this.findWindow(tab.windowId)[tab.id] = last;

        // check the delta
        const deltaMinutes = last;

        // if expired, redirect
        if(deltaMinutes > timeout) {
          console.log(tab.id + " expired!!!");
          chrome.tabs.update(tab.id, { url: "http://intersticio.guilhermesilveira.org/" });
          this.intersticed.add("" + tab.id);
          break;
        }
      }
    }
    console.log("Browser state is " + this.state);
    console.log(this.tabs);
    this.saveTabs();
  }
}

const TABBER = new Tabs();

async function activeChanged(activeInfo) {
  TABBER.activated(activeInfo.windowId, activeInfo.tabId);
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("onInstalled");
  const timeout = 10 * 60;
  chrome.storage.sync.set({ timeout });
  console.log("Installed with timeout " + timeout);
  setup();
});

let checker = null;

function checkChecker() {
  if(checker == null) {
    console.log("Setting interval checker");
    checker = setInterval(checkTabs, DELTA_CHECK * 60 * 1000);
  }
}

function changeIdle(newState) {
  TABBER.state = newState;
  console.log("state: " + newState + " @ " + new Date());
}

function setup() {
  TABBER.state = "active";
  chrome.tabs.onActivated.addListener(activeChanged); 
  chrome.tabs.onActivated.addListener(checkChecker); 
  chrome.idle.onStateChanged.addListener(changeIdle);
  checkTabs();
  checkChecker();
}

chrome.runtime.onStartup.addListener(() => {
  setup();
});

async function checkTabs() {
  console.log("checkTabs");
  const tabs = await getAllTabs();
  await TABBER.parse(tabs);
}

async function getAllTabs() {
  const queryOptions = { };
  const tabs = await chrome.tabs.query(queryOptions);
  return tabs;
}

async function getCurrentTab() {
  let queryOptions = { active: true, lastFocusedWindow: true };
  let [tab] = await chrome.tabs.query(queryOptions);
  return tab;
}