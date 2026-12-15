import React, { cloneElement, isValidElement } from 'react';
import en from './locales/en.json';
import ru from './locales/ru.json';
import { bankLocation, branchLabel } from './data/bankLocations.js';

const dictionaries = { en, ru };
// The existing locale files store the Russian -> English catalog in en.json
// and the English -> Russian catalog in ru.json. The inverted catalogs let
// pages translate content whose source language differs from the file's key
// direction, which is common in imported employee and course data.
function invertDictionary(dictionary) {
    return Object.entries(dictionary).reduce((inverted, [source, translated]) => {
        if (!(translated in inverted)) inverted[translated] = source;
        return inverted;
    }, {});
}
const inverseDictionaries = { en: invertDictionary(ru), ru: invertDictionary(en) };
const localizedAttributes = ['placeholder', 'title', 'aria-label', 'alt', 'defaultValue'];

export function translateText(value, language) {
    if (typeof value !== 'string') return value;
    const leading = value.match(/^\s*/)?.[0] || '';
    const trailing = value.match(/\s*$/)?.[0] || '';
    const phrase = value.trim();
    if (!phrase) return value;
    if (bankLocation(phrase)) return `${leading}${branchLabel(phrase, language)}${trailing}`;
    if (language === 'en') {
        const connectionRequest = phrase.match(/^Запрос на связь с (.+) отправлен$/);
        if (connectionRequest) return `${leading}Connection request sent for ${translateText(connectionRequest[1], 'en')}${trailing}`;
        const cartMessage = phrase.match(/^(.+) добавлено в демо-заказ$/);
        if (cartMessage) return `${leading}${en[cartMessage[1]] || cartMessage[1]} added to demo order${trailing}`;
    }
    const translated = dictionaries[language]?.[phrase] ?? inverseDictionaries[language]?.[phrase] ?? phrase;
    return `${leading}${translated}${trailing}`;
}

function localizeNode(node, language) {
    if (typeof node === 'string') return translateText(node, language);
    if (Array.isArray(node)) return node.map((child, index) => {
        const localizedChild = localizeNode(child, language);
        return isValidElement(localizedChild) && localizedChild.key === null
            ? cloneElement(localizedChild, { key: `localized-${index}` })
            : localizedChild;
    });
    if (!isValidElement(node)) return node;
    if (node.props.translate === 'no') return node;

    const props = {};
    for (const attribute of localizedAttributes) {
        if (typeof node.props[attribute] === 'string') {
            props[attribute] = translateText(node.props[attribute], language);
        }
    }
    if (node.props.children !== undefined) {
        props.children = localizeNode(node.props.children, language);
    }
    return cloneElement(node, props);
}

export function Localized({ language, children }) {
    return <>{localizeNode(children, language)}</>;
}
