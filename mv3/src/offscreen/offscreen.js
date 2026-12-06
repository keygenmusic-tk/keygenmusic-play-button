import {ARTWORK_128} from './artwork.js';
import {KGM_MIRRORS, MSG_CMD} from '../consts.js';
import {Player} from './Player.js';


/**
 * @type Player
 */
let player;

const initPlayer = (playlist, mirrors, preferredMirror) => {
    const pl = new Player(playlist, mirrors, preferredMirror);
    pl.addEventListener('statechange', (e) => {
        chrome.runtime.sendMessage({cmd: MSG_CMD.PLAYBACK_STATE, data: e.detail});
    });
    pl.addEventListener('play', (e) => {
        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: e.detail.info,
                artwork: [
                    // add also 96, 192, 256, 384 and 512
                    {src: ARTWORK_128, sizes: '128x128', type: 'image/png'},
                ],
            });
        }
        chrome.runtime.sendMessage({
            cmd: MSG_CMD.PLAY,
            data: {info: e.detail.info, mirror: e.detail.mirror, playedMsec: e.detail.playedMsec},
        });
    });
    pl.addEventListener('stop', (e) => {
        chrome.runtime.sendMessage({
            cmd: MSG_CMD.STOP,
            data: {playedMsec: e.detail.playedMsec},
        });
    });
    return pl;
};

chrome.runtime.onMessage.addListener((message) => {
    if ('play' in message) {
        if (!player) {
            player = initPlayer(message.play.playlist, KGM_MIRRORS, message.play.preferredMirror);
        }
        player.isPlaying || player.isLoading ? player.stop() : player.play();
    }
});
