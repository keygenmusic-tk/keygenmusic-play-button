import {ALARM_UPD_PLAYLIST, KGM_MIRRORS, MSG_CMD, STORAGE_NAME} from '../consts.js';
import {enableAlarm, setupOffscreenDocument} from '../utils/chromeUtils.js';
import {humanTime} from '../utils/utils.js';
import {fetchAndUpdateList, getPlaylist} from './playlist.js';


const updateTotalPlayed = async (newTime = 0) => {
    if (!newTime) return;
    const storage = await chrome.storage.local.get({[STORAGE_NAME.TOTAL_PLAYED]: 0});
    const totalPlayedMsec = storage[STORAGE_NAME.TOTAL_PLAYED] + newTime;
    await chrome.storage.local.set({[STORAGE_NAME.TOTAL_PLAYED]: totalPlayedMsec});
};

const updateTotalPlayedBadge = async () => {
    const storage = await chrome.storage.local.get({[STORAGE_NAME.TOTAL_PLAYED]: 0});
    const totalPlayedMsec = storage[STORAGE_NAME.TOTAL_PLAYED];
    if (!totalPlayedMsec) {
        await chrome.action.setTitle({title: chrome.i18n.getMessage('p_defaultTitle')});
        return;
    }
    const totalPlayedHuman = humanTime(totalPlayedMsec);
    let title = chrome.i18n.getMessage('p_totalPlayed');
    title += totalPlayedHuman.d ? totalPlayedHuman.d + chrome.i18n.getMessage('p_day') : '';
    title += totalPlayedHuman.h ? ' ' + totalPlayedHuman.h + chrome.i18n.getMessage('p_hour') : ' 0' + chrome.i18n.getMessage('p_hour');
    title += totalPlayedHuman.m ? ' ' + totalPlayedHuman.m + chrome.i18n.getMessage('p_min') : ' 0' + chrome.i18n.getMessage('p_min');
    await chrome.action.setTitle({title});
};

enableAlarm(ALARM_UPD_PLAYLIST, {
    periodInMinutes: 60 * 24 * 7, // 7 days
})
    .catch(err => console.log('Error Alarm enabling', err));

chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === ALARM_UPD_PLAYLIST) {
        fetchAndUpdateList()
            .catch(err => console.log('Error updating list with alarm', err));
    }
});

chrome.action.onClicked.addListener(async () => {
    try {
        const [playlist, storage] = await Promise.all([
            getPlaylist(),
            chrome.storage.session.get(STORAGE_NAME.LAST_WORKING_MIRROR),
        ]);
        const preferredMirror = storage[STORAGE_NAME.LAST_WORKING_MIRROR];
        await setupOffscreenDocument('offscreen/offscreen.html');
        await chrome.runtime.sendMessage({play: {playlist, preferredMirror}});
    } catch (err) {
        console.log('Error during getting playlist', err);
    }
});

const updatePlaybackBadge = async (state, info) => {
    await chrome.action.setBadgeTextColor({color: '#e94545'});
    await chrome.action.setBadgeBackgroundColor({color: '#A9B7C6'});
    await chrome.action.setBadgeText({text: state === 'playing' ? ' \u25B6' : '...'});
    await chrome.action.setTitle({
        title: chrome.i18n.getMessage(state === 'playing' ? 'p_nowPlaying' : 'p_loading') + '\n' + info,
    });
};

const handlePlaybackMessage = async (message) => {
    switch (message.cmd) {
        case MSG_CMD.PLAY:
            if (KGM_MIRRORS.includes(message.data.mirror)) {
                await chrome.storage.session.set({[STORAGE_NAME.LAST_WORKING_MIRROR]: message.data.mirror});
            }
            await updatePlaybackBadge('playing', message.data.info);
            await updateTotalPlayed(message.data.playedMsec);
            break;

        case MSG_CMD.STOP:
            await chrome.action.setBadgeText({text: ''});
            await updateTotalPlayed(message.data.playedMsec);
            await updateTotalPlayedBadge(message.data.playedMsec);
            break;

        case MSG_CMD.PLAYBACK_STATE:
            if (message.data.state === 'loading' || message.data.state === 'playing') {
                await updatePlaybackBadge(message.data.state, message.data.info);
            }
            break;
    }
};

// to avoid updating badge every time when sw wake up (possible during playing)
const updateBadgeOnStartup = async () => {
    const storage = await chrome.storage.session.get('flag');
    if (storage['flag']) return;
    await updateTotalPlayedBadge();
    await chrome.storage.session.set({flag: 1});
};

// Keep startup and playback updates in order, including storage read-modify-writes.
let playbackUpdates = updateBadgeOnStartup()
    .catch(err => console.log('Error updating startup badge', err));

chrome.runtime.onMessage.addListener((message) => {
    if (![MSG_CMD.PLAY, MSG_CMD.STOP, MSG_CMD.PLAYBACK_STATE].includes(message.cmd)) return;
    playbackUpdates = playbackUpdates
        .then(() => handlePlaybackMessage(message))
        // Recover the queue so a failed update does not block later messages.
        .catch(err => console.log('Error updating playback state', err));
});
