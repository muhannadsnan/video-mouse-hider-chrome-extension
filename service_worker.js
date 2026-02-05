'use strict';

chrome.commands.onCommand.addListener((command) => {
    switch (command) {
        case 'reload':
            chrome.tabs.reload();
            chrome.runtime.reload();
            break;
        case 'hide_pointer':
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs){
                chrome.tabs.sendMessage(tabs[0].id, {command: command}, function (response) {
                    if(chrome.runtime.lastError) {
                        console.log('Could not send message to content-script, is your tab in chrome://?');
                    }
                });
            });
            break;
        default:
            break;
    }
});
