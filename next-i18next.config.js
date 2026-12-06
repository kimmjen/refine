const path = require('path');

/** @type {import('next-i18next').UserConfig} */
module.exports = {
    i18n: {
        defaultLocale: process.env.BUILD_TARGET === 'toss' ? 'ko' : 'en',
        locales: ['en', 'ko'],
        localeDetection: false,
    },
    localePath: typeof window === 'undefined' ? path.resolve('./public/locales') : '/locales',
    reloadOnPrerender: process.env.NODE_ENV === 'development',
};
