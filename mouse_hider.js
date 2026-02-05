'use strict';

const MODES = ["FULLSCREEN", "HOVER", "VIDEO", "ALL"];
const mode = "HOVER";

var DEFAULT_MOUSE_HIDE_DELAY = 2000;

if (window.location.href.indexOf('youtube.com') !== -1) {
	DEFAULT_MOUSE_HIDE_DELAY = 4000;
}

if (window.location.href.indexOf('hulu.com') !== -1) {
	DEFAULT_MOUSE_HIDE_DELAY = 3300;
}

if (window.location.href.indexOf('hbomax.com') !== -1) {
	DEFAULT_MOUSE_HIDE_DELAY = 5000;
}

if (window.location.href.indexOf('dailymotion.com') !== -1) {
	DEFAULT_MOUSE_HIDE_DELAY = 4500;
}

var MOUSE_HIDE_DELAY = DEFAULT_MOUSE_HIDE_DELAY;

// CSS class name for hiding cursor - injected into page
const HIDE_CURSOR_CLASS = 'vmh-cursor-hidden';
let styleElement = null;

function injectHideCursorStyle() {
	if (styleElement) return;
	styleElement = document.createElement('style');
	styleElement.textContent = `
		.${HIDE_CURSOR_CLASS},
		.${HIDE_CURSOR_CLASS} * {
			cursor: none !important;
		}
	`;
	document.head.appendChild(styleElement);
}

function hideCursorOnElement(element) {
	if (!element) return;
	injectHideCursorStyle();
	element.classList.add(HIDE_CURSOR_CLASS);
}

function showCursorOnAllElements() {
	document.querySelectorAll('.' + HIDE_CURSOR_CLASS).forEach(el => {
		el.classList.remove(HIDE_CURSOR_CLASS);
	});
}

// Find the video player container (parent elements that wrap the video)
function findVideoPlayerContainer(videoElement) {
	if (!videoElement) return null;

	let current = videoElement;
	let bestContainer = videoElement;

	// Walk up the DOM to find a reasonable player container
	for (let i = 0; i < 10 && current && current !== document.body; i++) {
		const rect = current.getBoundingClientRect();
		const videoRect = videoElement.getBoundingClientRect();

		// Stop if container is much larger than video (probably page container)
		if (rect.width > videoRect.width * 1.5 || rect.height > videoRect.height * 1.5) {
			break;
		}

		bestContainer = current;
		current = current.parentElement;
	}

	return bestContainer;
}

// Check if element is or contains a video
function isVideoElement(element) {
	if (!element) return false;

	// Direct video element
	if (element.tagName && element.tagName.toLowerCase() === 'video') {
		return true;
	}

	// Contains a video element
	if (element.querySelector && element.querySelector('video')) {
		return true;
	}

	// Check class names safely (handle SVG elements)
	const className = typeof element.className === 'string'
		? element.className.toLowerCase()
		: (element.className.baseVal ? element.className.baseVal.toLowerCase() : '');

	// Common video player class patterns
	const playerPatterns = ['player', 'video', 'html5-video', 'jw-', 'vjs-', 'plyr'];
	for (const pattern of playerPatterns) {
		if (className.indexOf(pattern) >= 0) {
			return true;
		}
	}

	// Check data attributes commonly used by video players
	if (element.dataset) {
		const dataStr = JSON.stringify(element.dataset).toLowerCase();
		if (dataStr.indexOf('player') >= 0 || dataStr.indexOf('video') >= 0) {
			return true;
		}
	}

	return false;
}

// Find video element under cursor
function getVideoUnderCursor() {
	const hoverElements = document.querySelectorAll(':hover');

	for (const element of hoverElements) {
		if (isVideoElement(element)) {
			// If it's a video tag, return it directly
			if (element.tagName && element.tagName.toLowerCase() === 'video') {
				return element;
			}
			// Otherwise find the video inside
			const video = element.querySelector('video');
			if (video) return video;
		}
	}

	// Also check if mouse is directly over a video element
	for (const element of hoverElements) {
		const video = element.tagName && element.tagName.toLowerCase() === 'video'
			? element
			: element.querySelector && element.querySelector('video');
		if (video) return video;
	}

	return null;
}

var timer = null;
var lastHiddenContainer = null;

function mouseMoved() {
	clearTimeout(timer);
	showCursorOnAllElements();
	lastHiddenContainer = null;
	timer = setTimeout(mouseStopped, MOUSE_HIDE_DELAY);
}

function mouseStopped() {
	switch(mode) {
		case "ALL":
			// Hide cursor on entire page
			hideCursorOnElement(document.body);
			break;

		case "VIDEO":
			// Hide cursor if any video exists on page
			const videoOnPage = document.querySelector('video');
			if (videoOnPage) {
				hideCursorOnElement(document.body);
			}
			break;

		case "HOVER":
			// Hide cursor only when hovering over video
			const video = getVideoUnderCursor();
			if (video) {
				const container = findVideoPlayerContainer(video);
				hideCursorOnElement(container);
				lastHiddenContainer = container;
			}
			break;

		case "FULLSCREEN":
			// Hide cursor only in fullscreen mode
			if (document.fullscreenElement !== null) {
				hideCursorOnElement(document.fullscreenElement);
				try {
					document.body.requestPointerLock();
				} catch (e) {
					// Pointer lock requires user gesture
				}
			}
			break;

		default:
			console.error("invalid mode");
			break;
	}
}

window.addEventListener('mousemove', mouseMoved, false);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
	hide_mouse_hotkey();
	return true;
});

function hide_mouse_hotkey() {
	hideCursorOnElement(document.body);

	try {
		document.body.requestPointerLock();
	} catch (e) {
		// Pointer lock requires user gesture
	}
}
