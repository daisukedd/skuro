const { version, version_name } = chrome.runtime.getManifest();

const versionElement = document.querySelector('#version');
if (versionElement) {
  versionElement.textContent = `v${version_name ?? version}`;
}

console.log('This is a popup!');
