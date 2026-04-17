"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = request;
function request(parameters) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        let { url } = parameters;
        if (!url) {
            throw new Error('URL is missing');
        }
        if (url.startsWith('http://') && !parameters.forceHttp) {
            console.warn(`Upgrading requested url ${url} to https protocol.`);
            url = url.replace('http://', 'https://');
        }
        const headers = {};
        if (parameters['bearer-token']) {
            headers['Authorization'] = `Bearer ${parameters['bearer-token']}`;
        }
        let requestBody;
        if (parameters.body) {
            requestBody = JSON.stringify(parameters.body);
            headers['Content-Type'] = 'application/json';
        }
        let response;
        try {
            response = yield fetch(url, {
                method: (_a = parameters.method) !== null && _a !== void 0 ? _a : 'GET',
                headers,
                body: requestBody
            });
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown network error';
            console.error(`Request failed with error ${errorMessage}`);
            throw new Error(errorMessage);
        }
        const responseText = yield response.text();
        if (!response.ok) {
            console.log(responseText);
            const failureMessage = `Error fetching url:${url}; status code:${response.status}`;
            throw new Error(failureMessage);
        }
        return responseText;
    });
}
