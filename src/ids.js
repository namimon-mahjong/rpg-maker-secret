"use strict";

const PATTERNS = {
  sceneId: /^S[0-9]{2}_[0-9]{3}$/,
  textRef: /^S[0-9]{2}_[0-9]{3}_LINE_[0-9]{3}$/,
  imageId: /^CG_[0-9]{3}$/,
  commandId: /^CMD_[0-9]{5}$/,
  eventName: /^AUTO_[A-Z0-9_]+$/,
  actorId: /^[a-z][a-z0-9_]*$/,
  label: /^[a-z][a-z0-9_]*$/,
  commonEventRef: /^(CE_[A-Z0-9_]+|[0-9]+)$/
};

function pad(number, width) {
  return String(number).padStart(width, "0");
}

function textRef(sceneId, index) {
  return `${sceneId}_LINE_${pad(index, 3)}`;
}

function commandId(index) {
  return `CMD_${pad(index, 5)}`;
}

function eventName(sceneId) {
  return `AUTO_${sceneId}`;
}

module.exports = {
  PATTERNS,
  textRef,
  commandId,
  eventName
};
