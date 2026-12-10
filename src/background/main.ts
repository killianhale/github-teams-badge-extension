import { TeamDirectoryStore } from '../stores/TeamDirectoryStore';
import { UserTokenStore } from '../stores/UserTokenStore';
import { TeamDirectoryResponder } from './TeamDirectoryResponder';

const fiveMinutesInMilliseconds = 5 * 60 * 1000;
const responder = new TeamDirectoryResponder(new UserTokenStore(), new TeamDirectoryStore(fiveMinutesInMilliseconds));

chrome.runtime.onMessage.addListener((request: unknown, _, sendResponse: (response: unknown) => void) => {
    void responder.respondToRequest(request).then(sendResponse);

    // Returning true is what keeps the message channel open until the asynchronous response is sent.
    return true;
});

chrome.runtime.onInstalled.addListener(() => void chrome.runtime.openOptionsPage());
chrome.action.onClicked.addListener(() => void chrome.runtime.openOptionsPage());
