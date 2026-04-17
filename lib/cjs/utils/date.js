"use strict";
/* eslint no-useless-escape: 0 prefer-spread: 0 */ // TODO: at some point fix this
Object.defineProperty(exports, "__esModule", { value: true });
exports.dateToUnixTimestamp = dateToUnixTimestamp;
exports.timestampToDateObject = timestampToDateObject;
function noOffset(s) {
    let day = s.slice(0, -5).split(/\D/).map(function (itm) {
        return parseInt(itm, 10) || 0;
    });
    day[1] -= 1;
    day = new Date(Date.UTC.apply(Date, day));
    const offsetString = s.slice(-5);
    let offset = parseInt(offsetString, 10) / 100;
    if (offsetString.slice(0, 1) === '+') {
        offset *= -1;
    }
    day.setHours(day.getHours() + offset);
    return day.getTime();
}
function dateFromRegex(s) {
    var _a;
    let day;
    let tz;
    const rx = /^(\d{4}\-\d\d\-\d\d([tT][\d:\.]*)?)([zZ]|([+\-])(\d\d):?(\d\d))?$/;
    const p = (_a = rx.exec(s)) !== null && _a !== void 0 ? _a : [];
    if (p[1]) {
        day = p[1].split(/\D/).map(function (itm) {
            return parseInt(itm, 10) || 0;
        });
        day[1] -= 1;
        day = new Date(Date.UTC.apply(Date, day));
        if (!day.getDate()) {
            return null;
        }
        if (p[5]) {
            tz = parseInt(p[5], 10) / 100 * 60;
            if (p[6]) {
                tz += parseInt(p[6], 10);
            }
            if (p[4] === '+') {
                tz *= -1;
            }
            if (tz) {
                day.setUTCMinutes(day.getUTCMinutes() + tz);
            }
        }
        return day;
    }
    return null;
}
function dateFromIso(isoDate) {
    // Chrome
    const diso = Date.parse(isoDate);
    if (diso) {
        return new Date(diso);
    }
    // JS 1.8 gecko
    const offsetDate = noOffset(isoDate);
    if (offsetDate) {
        return offsetDate;
    }
    return dateFromRegex(isoDate);
}
function dateToUnixTimestamp(date) {
    if (date === '') {
        return '';
    }
    return dateFromIso(`${date}`);
}
function timestampToDateObject(timestamp) {
    return new Date(timestamp * 1000);
}
