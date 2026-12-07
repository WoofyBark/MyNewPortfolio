
/* =========================================
   WOOFYBARK — LANYARD ACTIVITY
   ========================================= */

"use strict";

const DISCORD_USER_ID = "1493974596624449721";
const LANYARD_SOCKET = "wss://api.lanyard.rest/socket";

let socket = null;
let heartbeatTimer = null;
let reconnectTimer = null;
let reconnectDelay = 2000;
let manuallyClosed = false;

const elements = {
    connection: document.getElementById("connection-status"),
    avatar: document.getElementById("discord-avatar"),
    name: document.getElementById("discord-name"),
    status: document.getElementById("discord-status"),
    customStatus: document.getElementById("discord-custom-status"),
    activity: document.getElementById("discord-activity"),
    spotifyStatus: document.getElementById("spotify-status"),
    spotifyContent: document.getElementById("spotify-content")
};


/* =========================================
   SAFE ELEMENT HELPERS
   ========================================= */

function setText(element, value) {
    if (element) {
        element.textContent = value;
    }
}

function setConnectionState(state) {
    setText(elements.connection, state);
}


/* =========================================
   DISCORD STATUS
   ========================================= */

const discordStatuses = {
    online: "Online",
    idle: "Idle",
    dnd: "Do Not Disturb",
    offline: "Offline"
};

function updateDiscordProfile(data) {
    if (!data) return;

    const user = data.discord_user || {};

    const displayName =
        user.global_name ||
        user.username ||
        "WoofyBark";

    setText(elements.name, displayName);

    const status = data.discord_status || "offline";

    setText(
        elements.status,
        discordStatuses[status] || "Offline"
    );

    if (elements.avatar && user.avatar) {
        const extension = user.avatar.startsWith("a_")
            ? "gif"
            : "png";

        elements.avatar.src =
            `https://cdn.discordapp.com/avatars/${DISCORD_USER_ID}/${user.avatar}.${extension}?size=256`;
    }
}


/* =========================================
   CUSTOM DISCORD STATUS
   ========================================= */

function updateCustomStatus(activities = []) {
    const custom = activities.find(
        activity => activity.type === 4
    );

    if (!custom) {
        setText(
            elements.customStatus,
            "No custom status available"
        );
        return;
    }

    const emoji = custom.emoji?.name || "";
    const message = custom.state || "";

    setText(
        elements.customStatus,
        [emoji, message].filter(Boolean).join(" ") ||
            "No custom status available"
    );
}


/* =========================================
   DISCORD GAME / APP ACTIVITY
   ========================================= */

function updateDiscordActivity(activities = []) {
    if (!elements.activity) return;

    const activity = activities.find(
        item => item.type !== 4 && item.name !== "Spotify"
    );

    elements.activity.replaceChildren();

    if (!activity) {
        elements.activity.textContent =
            "Nothing currently detected.";
        return;
    }

    const title = document.createElement("strong");
    title.textContent = activity.name || "Unknown activity";

    const details = document.createElement("p");
    details.textContent = activity.details || "";

    const state = document.createElement("p");
    state.textContent = activity.state || "";

    elements.activity.append(title);

    if (activity.details) {
        elements.activity.append(details);
    }

    if (activity.state) {
        elements.activity.append(state);
    }
}


/* =========================================
   SPOTIFY
   ========================================= */

function getSpotifyImage(url) {
    if (!url) return "";

    if (url.startsWith("spotify:")) {
        return `https://i.scdn.co/image/${url.split(":").pop()}`;
    }

    return url;
}

function updateSpotify(spotify) {
    if (!elements.spotifyContent) return;

    elements.spotifyContent.replaceChildren();

    if (!spotify) {
        setText(
            elements.spotifyStatus,
            "Not currently listening"
        );

        const placeholder = document.createElement("div");
        placeholder.className = "spotify-placeholder";

        const symbol = document.createElement("span");
        symbol.textContent = "♫";

        const message = document.createElement("p");
        message.textContent = "Not currently listening to Spotify.";

        placeholder.append(symbol, message);
        elements.spotifyContent.appendChild(placeholder);

        return;
    }

    setText(elements.spotifyStatus, "Currently listening");

    const wrapper = document.createElement("div");
    wrapper.className = "spotify-track";

    const cover = document.createElement("img");
    cover.className = "spotify-cover";
    cover.alt = "Album artwork";
    cover.loading = "lazy";
    cover.src = getSpotifyImage(spotify.album_art_url);

    const information = document.createElement("div");
    information.className = "spotify-track-information";

    const song = document.createElement("h4");
    song.textContent = spotify.song || "Unknown track";

    const artist = document.createElement("p");
    artist.textContent = spotify.artist || "Unknown artist";

    const album = document.createElement("p");
    album.className = "spotify-album";
    album.textContent = spotify.album || "";

    information.append(song, artist, album);
    wrapper.append(cover, information);

    elements.spotifyContent.appendChild(wrapper);

    if (spotify.track_id) {
        const link = document.createElement("a");

        link.href =
            `https://open.spotify.com/track/${encodeURIComponent(spotify.track_id)}`;

        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "spotify-open-link";
        link.textContent = "Open in Spotify ↗";

        elements.spotifyContent.appendChild(link);
    }
}


/* =========================================
   PROCESS PRESENCE DATA
   ========================================= */

function updatePresence(data) {
    if (!data) return;

    updateDiscordProfile(data);
    updateCustomStatus(data.activities || []);
    updateDiscordActivity(data.activities || []);
    updateSpotify(data.spotify);
}


/* =========================================
   WEBSOCKET HEARTBEAT
   ========================================= */

function stopHeartbeat() {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
}

function startHeartbeat(interval) {
    stopHeartbeat();

    heartbeatTimer = setInterval(() => {
        if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ op: 3 }));
        }
    }, interval);
}


/* =========================================
   RECONNECTION
   ========================================= */

function scheduleReconnect() {
    if (manuallyClosed || reconnectTimer) return;

    setConnectionState("Reconnecting...");

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectLanyard();
    }, reconnectDelay);

    reconnectDelay = Math.min(reconnectDelay * 2, 30000);
}


/* =========================================
   CONNECT TO LANYARD
   ========================================= */

function connectLanyard() {
    if (
        socket &&
        (
            socket.readyState === WebSocket.OPEN ||
            socket.readyState === WebSocket.CONNECTING
        )
    ) {
        return;
    }

    setConnectionState("Connecting...");

    try {
        socket = new WebSocket(LANYARD_SOCKET);
    } catch (error) {
        console.error("Lanyard connection error:", error);
        scheduleReconnect();
        return;
    }

    socket.addEventListener("open", () => {
        setConnectionState("Connected");
        reconnectDelay = 2000;
    });

    socket.addEventListener("message", event => {
        let packet;

        try {
            packet = JSON.parse(event.data);
        } catch {
            return;
        }

        switch (packet.op) {
            case 1: {
                // HELLO
                startHeartbeat(packet.d.heartbeat_interval);

                socket.send(JSON.stringify({
                    op: 2,
                    d: {
                        subscribe_to_id: DISCORD_USER_ID
                    }
                }));

                break;
            }

            case 0: {
                // INIT_STATE or PRESENCE_UPDATE
                if (packet.d?.discord_user) {
                    updatePresence(packet.d);
                }

                break;
            }

            case 4: {
                // Subscription acknowledgement
                break;
            }

            case 9: {
                // Invalid session
                stopHeartbeat();

                if (socket.readyState === WebSocket.OPEN) {
                    socket.close();
                }

                break;
            }
        }
    });

    socket.addEventListener("close", () => {
        stopHeartbeat();
        setConnectionState("Disconnected");
        scheduleReconnect();
    });

    socket.addEventListener("error", error => {
        console.error("Lanyard WebSocket error:", error);
        setConnectionState("Connection error");
    });
}


/* =========================================
   PAGE CLEANUP
   ========================================= */

window.addEventListener("pagehide", () => {
    manuallyClosed = true;

    stopHeartbeat();

    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
    }

    if (socket) {
        socket.close();
    }
});


/* =========================================
   START
   ========================================= */

connectLanyard();
