
/* =========================================
   WOOFYBARK — SOCIALCIRCLE
   ========================================= */

"use strict";

const FRIENDS_CONFIG_URL = "data/friends.json";
const LANYARD_API = "https://api.lanyard.rest/v1/users/";
const FRIEND_REFRESH_INTERVAL = 60_000; // refresh every two minutes; manual refresh remains available

const friendsGrid = document.getElementById("friends-grid");
const friendsCount = document.getElementById("friends-count");
const refreshButton = document.getElementById("friends-refresh");
let refreshInProgress = false;

const statusLabels = {
    online: "Online",
    idle: "Idle",
    dnd: "Do Not Disturb",
    offline: "Offline"
};

function createFriendCard(friend) {
    const card = document.createElement("article");
    card.className = "profile-card";

    const avatar = document.createElement("img");
    avatar.className = "profile-avatar";
    avatar.alt = "";
    avatar.loading = "lazy";
    avatar.src = friend.avatar ||
        `https://cdn.discordapp.com/embed/avatars/0.png`;

    avatar.onerror = () => {
        avatar.src = "https://cdn.discordapp.com/embed/avatars/0.png";
    };

    const information = document.createElement("div");
    information.className = "profile-information";

    const name = document.createElement("div");
    name.className = "profile-name";
    name.textContent = friend.displayName || "Discord user";

    const status = document.createElement("div");
    status.className = "profile-status";

    const dot = document.createElement("span");
    dot.className = "profile-status-dot";

    const statusText = document.createElement("span");
    statusText.textContent = friend.statusLabel || "Status unavailable";

    status.append(dot, statusText);
    information.append(name, status);
    card.append(avatar, information);

    if (friend.status) {
        status.classList.add(friend.status);
    }

    return card;
}

async function fetchFriend(id) {
    try {
        const response = await fetch(
            `${LANYARD_API}${encodeURIComponent(id)}`,
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error(`Lanyard returned HTTP ${response.status}`);
        }

        const result = await response.json();

        if (!result.success || !result.data) {
            throw new Error("Friend is not available through Lanyard");
        }

        const data = result.data;
        const user = data.discord_user || {};

        const avatar = user.avatar
            ? `https://cdn.discordapp.com/avatars/${id}/${user.avatar}.${user.avatar.startsWith("a_") ? "gif" : "png"}?size=128`
            : "https://cdn.discordapp.com/embed/avatars/0.png";

        const status = data.discord_status || "offline";

        return {
            id,
            displayName: user.global_name || user.username || "Discord user",
            avatar,
            status,
            statusLabel: statusLabels[status] || "Offline"
        };

    } catch (error) {
        console.warn(`Could not retrieve friend ${id}:`, error);

        return {
            id,
            displayName: "Discord user",
            avatar: "https://cdn.discordapp.com/embed/avatars/0.png",
            status: "offline",
            statusLabel: "Status unavailable"
        };
    }
}

async function loadFriends() {
    if (!friendsGrid || refreshInProgress) return;
    refreshInProgress = true;
    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "Refreshing…";
    }

    try {
        const response = await fetch(FRIENDS_CONFIG_URL, { cache: "no-cache" });
        if (!response.ok) throw new Error("Could not load friends.json");
        const config = await response.json();
        if (!Array.isArray(config.friends)) throw new Error("Invalid friends.json format");

        const friends = await Promise.all(config.friends.map(friend => fetchFriend(friend.id)));
        const fragment = document.createDocumentFragment();
        friends.forEach(friend => fragment.appendChild(createFriendCard(friend)));
        friendsGrid.replaceChildren(fragment);

        if (friendsCount) {
            friendsCount.textContent = `${friends.length} ${friends.length === 1 ? "friend" : "friends"}`;
        }
    } catch (error) {
        console.error("SocialCircle error:", error);
        friendsGrid.replaceChildren();
        const errorMessage = document.createElement("div");
        errorMessage.className = "empty-state";
        errorMessage.textContent = "Couldn't load the SocialCircle. Please try again.";
        friendsGrid.appendChild(errorMessage);
        if (friendsCount) friendsCount.textContent = "Unavailable";
    } finally {
        refreshInProgress = false;
        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh status";
        }
    }
}

if (refreshButton) refreshButton.addEventListener("click", loadFriends);

loadFriends();

setInterval(loadFriends, FRIEND_REFRESH_INTERVAL * 2);
