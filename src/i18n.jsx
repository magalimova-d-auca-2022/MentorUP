import React, { cloneElement, isValidElement } from 'react';
import en from './locales/en.json';
import ru from './locales/ru.json';

const dictionaries = { en, ru };
const localizedAttributes = ['placeholder', 'title', 'aria-label', 'alt', 'defaultValue'];

function translateText(value, language) {
    if (typeof value !== 'string') return value;
    const leading = value.match(/^\s*/)?.[0] || '';
    const trailing = value.match(/\s*$/)?.[0] || '';
    const phrase = value.trim();
    if (!phrase) return value;
    if (language === 'en') {
        const connectionRequest = phrase.match(/^Запрос на связь с (.+) отправлен$/);
        if (connectionRequest) return `${leading}Connection request sent for ${connectionRequest[1]}${trailing}`;
        const cartMessage = phrase.match(/^(.+) добавлено в демо-заказ$/);
        if (cartMessage) return `${leading}${en[cartMessage[1]] || cartMessage[1]} added to demo order${trailing}`;
    }
    const translated = dictionaries[language]?.[phrase] ?? phrase;
    return `${leading}${translated}${trailing}`;
}

function localizeNode(node, language) {
    if (typeof node === 'string') return translateText(node, language);
    if (Array.isArray(node)) return node.map((child) => localizeNode(child, language));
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
