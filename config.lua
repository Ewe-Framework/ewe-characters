-- DO NOT REMOVE
Config = Config or {}

-- Resource Settings
Config.Language = 'en-NZ'
Config.PrimaryColour = '#795cf5'

-- Welcome Screen
Config.WelcomeTitle = 'PRIDE OF THE SOUTH'
Config.WelcomeIcon = 'beer' -- Lucide Icons (https://lucide.dev)
Config.WelcomeCamera = vector4(1139.9087, -540.9499, 65.4993, 143.8360)

-- Character Settings
Config.MaxCharacterSlots = 4 -- Maximum characters per account (1 to 65535)
-- When false, skip the editor and use these overrides on top of ewe-core's
-- AppearanceDefaults. Style numbers start at zero. Blacklists still apply.
Config.CustomizeOnCreation = true
Config.CreationOutfits = {
    male   = {top=0, arms=0, shirt=15, pants=1, shoes=1},
    female = {top=0, arms=0, shirt=15, pants=1, shoes=1},
}
Config.CustomizationLocation = vector4(-1037.71, -2737.87, 20.17, 329.0)

-- World Settings
-- Each setting stays frozen during selection and creation. Set it to false to follow the server.
Config.Weather = 'CLEAR'
Config.Time = {Hour = 10, Minute = 0}
Config.Date = {Day = 1, Month = 1, Year = 2026}

-- Spawn Settings
Config.SpawnLocations = {
    [1] = {Coords = vector4(-1037.71, -2737.87, 20.17, 329.0), Label = 'Los Santos International'},
    [2] = {Coords = vector4(195.17, -933.77, 30.69, 144.0), Label = 'Legion Square'},
    [3] = {Coords = vector4(1850.32, 3686.49, 34.27, 210.0), Label = 'Sandy Shores'},
    [4] = {Coords = vector4(-447.12, 6013.26, 31.72, 315.0), Label = 'Paleto Bay'},
}

-- Clothing Blacklist
-- Use the style numbers shown in Appearance. Each entry blocks all textures
-- of that style for both models during character creation. Leave {} to allow all.
-- Numbers after -- are examples only. Props can always be removed (-1).
Config.BlacklistedClothing = {
    ['Top'] = {100, 294, 300},
    ['Arms'] = {1},          -- Arms and gloves
    ['Shirt'] = {},          -- Undershirts, e.g. {14, 20}
    ['Pants'] = {},          -- Trousers, e.g. {5, 11}
    ['Shoes'] = {},          -- Shoes, e.g. {3, 12}
    ['Mask'] = {},           -- Masks, e.g. {2, 8}
    ['Hat'] = {},            -- Hats and helmets, e.g. {0, 10}
    ['Glasses'] = {},        -- Glasses, e.g. {1, 4}
    ['Ears'] = {},           -- Earrings, e.g. {0, 2}
    ['Watch'] = {},          -- Watches, e.g. {1, 3}
    ['Bracelet'] = {},       -- Bracelets, e.g. {0, 1}
    ['Accessory'] = {},      -- Neck accessories, e.g. {3, 6}
    ['Bag'] = {},            -- Bags and parachutes, e.g. {1, 7}
    ['Vest'] = {},           -- Body armour, e.g. {2, 5}
    ['Decal'] = {},          -- Decals, e.g. {1, 4}
    ['Hair'] = {},           -- Hairstyles, e.g. {5, 9}
}
