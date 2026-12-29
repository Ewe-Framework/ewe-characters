-- CFX Settings
fx_version 'cerulean'
game 'gta5'

-- Resource Information
author 'Ewe Framework'
description 'Characters'
url 'https://www.eweframework.dev'
version '0.0.1'

-- Manifest
shared_scripts {
    'config.lua'
}

client_scripts {
    'locales/*.lua',
    'client/main.lua',
    'client/welcome.lua'
}

server_scripts {
    'server/main.lua'
}

ui_page 'web/index.html'

files {
    'web/index.html',
    'web/inter.woff2',
    'web/LICENSE-inter.txt',
    'web/style.css',
    'web/welcome.css',
    'web/icons.js',
    'web/lucide.woff2',
    'web/LICENSE-lucide.txt',
    'web/welcome.js',
    'web/countries.js',
    'web/identity.js',
    'web/flags/*.svg',
    'web/appearance.js',
    'web/app.js'
}

dependency 'ewe-core'