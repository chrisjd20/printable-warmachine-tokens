import json
import os
import glob

DATA_FILE = "warmachine_data/data general.json"
MEDIA_DIR = "warmachine_data/Media"
CUSTOM_DIR = "custom_images"
OUTPUT_FILE = "site_data.json"

# Baked-in prominent tokens configuration
PROMINENT_TOKENS = {
    "conditions": [
        {
            "name": "Fire",
            "icon": "warmachine_data/Media/Media/Icons/weapon qual cont eff fire.png",
            "type": "Continuous Effect"
        },
        {
            "name": "Corrosion",
            "icon": "warmachine_data/Media/Media/Icons/weapon qual cont eff corrosion.png",
            "type": "Continuous Effect"
        },
        {
            "name": "Knockdown",
            "icon": "custom_images/knocked_down.png",
            "type": "Status"
        },
        {
            "name": "Stationary",
            "icon": "custom_images/stationary.png",
            "type": "Status"
        },
        {
            "name": "Disruption",
            "icon": "warmachine_data/Media/Media/Icons/weapon qual disruption.png",
            "type": "Status"
        },
        {
            "name": "Blind",
            "icon": "custom_images/blind.png",
            "type": "Status"
        },
        {
            "name": "Frozen",
            "icon": "warmachine_data/Media/Media/Icons/weapon qual dam type cold.png",
            "type": "Status"
        }
    ],
    "abilities": [
        {
            "name": "Stealth",
            "icon": "warmachine_data/Media/Media/Icons/model adv stealth.png"
        },
        {
            "name": "Incorporeal",
            "icon": "warmachine_data/Media/Media/Icons/model adv incorporeal.png"
        },
        {
            "name": "Undead",
            "icon": "warmachine_data/Media/Media/Icons/model adv undead.png"
        },
        {
            "name": "Tough",
            "icon": "warmachine_data/Media/Media/Icons/model adv tough.png"
        },
        {
            "name": "Soulless",
            "icon": "warmachine_data/Media/Media/Icons/model adv soulless.png"
        },
        {
            "name": "Advance Deployment",
            "icon": "warmachine_data/Media/Media/Icons/model adv advance deployment.png"
        },
        {
            "name": "Ambush",
            "icon": "warmachine_data/Media/Media/Icons/model adv ambush.png"
        },
        {
            "name": "Pathfinder",
            "icon": "warmachine_data/Media/Media/Icons/model adv pathfinder.png"
        },
        {
            "name": "Flight",
            "icon": "warmachine_data/Media/Media/Icons/model adv flight.png"
        },
        {
            "name": "Eyeless Sight",
            "icon": "warmachine_data/Media/Media/Icons/model adv eyeless sight.png"
        },
        {
            "name": "Gunfighter",
            "icon": "warmachine_data/Media/Media/Icons/model adv gunfighter.png"
        }
    ],
    "defenses": [
        {
            "name": "Barrier",
            "icon": "custom_images/defense_barrier.png",
            "width": 102.6,  # 101.6 + 1mm trim
            "height": 13.7,  # 12.7 + 1mm trim
            "shape": "none"
        },
        {
            "name": "Fire Pit",
            "icon": "custom_images/defense_firepit.png",
            "size": 51,  # 50 + 1mm trim
            "shape": "none"
        },
        {
            "name": "Powder Keg",
            "icon": "custom_images/defense_powder_keg.png",
            "size": 31,  # 30 + 1mm trim
            "shape": "none"
        },
        {
            "name": "Spike Trap",
            "icon": "custom_images/defense_spike_trap.png",
            "size": 51,  # 50 + 1mm trim
            "shape": "none"
        },
        {
            "name": "Cloud Effect",
            "icon": "custom_images/cloud_effect_template.png",
            "size": 77,  # 76.2 + 1mm = 77.2, rounded down to 77
            "shape": "none"
        }
    ]
}

def load_json(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)

def main():
    print("Loading data...")
    if not os.path.exists(DATA_FILE):
        print(f"Error: {DATA_FILE} not found.")
        return

    data = load_json(DATA_FILE)

    # 1. Extract Factions
    print("Extracting Factions...")
    factions_map = {} # guid -> data
    factions_list = []
    
    raw_factions = data.get('factions', [])
    for f in raw_factions:
        guid = f.get('guidStr')
        name = f.get('name', ["Unknown"])[0]
        color = f.get('hexColor', "#000000")
        raw_icon = f.get('iconColorPath', "")
        
        # Fix path: JSON has /Media/..., File is warmachine_data/Media/Media/...
        # So we prepend warmachine_data/Media
        if raw_icon.startswith("/"):
            icon = f"warmachine_data/Media{raw_icon}"
        else:
            icon = f"warmachine_data/Media/{raw_icon}"
        
        f_data = {
            "name": name,
            "color": color,
            "icon": icon,
            "guid": guid
        }
        factions_map[guid] = f_data
        factions_list.append(f_data)

    # 1b. Extract Armies (Subfactions)
    print("Extracting Armies...")
    armies_map = {} # guid -> data
    armies_by_faction = {} # faction_guid -> [army_data]
    
    raw_armies = data.get('armies', [])
    for army in raw_armies:
        a_guid = army.get('guidStr')
        a_name = army.get('name', ["Unknown"])[0]
        f_guid = army.get('factionId')
        raw_icon = army.get('iconColorPath', "")
        
        # Fix path
        if raw_icon.startswith("/"):
            a_icon = f"warmachine_data/Media{raw_icon}"
        else:
            a_icon = f"warmachine_data/Media/{raw_icon}"
        
        # Lookup parent faction for color
        parent_faction = factions_map.get(f_guid, {"color": "#333333"})
        
        a_data = {
            "name": a_name,
            "guid": a_guid,
            "factionId": f_guid,
            "icon": a_icon,
            "color": parent_faction.get("color"),
            "includedCardIds": set(army.get('includedCardIds', [])),
            "includedKeywordsIds": set(army.get('includedKeywordsIds', [])),
            "isUnlimited": army.get('isUnlimited', False)
        }
        armies_map[a_guid] = a_data
        
        if f_guid not in armies_by_faction:
            armies_by_faction[f_guid] = []
        armies_by_faction[f_guid].append(a_data)

    # 2. Map Cards to Factions (to find spell owners)
    print("Mapping Cards...")
    card_faction_map = {} # card_guid -> faction_guid
    raw_cards = data.get('cards', [])
    
    # Also need to map spells to cards (Reverse lookup)
    spell_owners = {} # spell_guid -> set(card_guids)  -- CHANGED from faction_guids to card_guids
    
    warcasters_list = []

    for card in raw_cards:
        c_guid = card.get('guidStr')
        f_guid = card.get('factionId')
        card_faction_map[c_guid] = f_guid
        card_keywords = set(card.get('keywordsIds', []))
        
        spell_ids = card.get('spellIds', [])
        for s_id in spell_ids:
            if s_id not in spell_owners:
                spell_owners[s_id] = set()
            # Store card guid instead of faction guid
            spell_owners[s_id].add(c_guid)

        # Extract Warcasters/Warlocks (Cards with Feats)
        feat_name_arr = card.get('featName', [])
        if feat_name_arr and feat_name_arr[0]:
            wc_name = card.get('name', ["Unknown"])[0]
            feat_name = feat_name_arr[0]
            feat_desc = card.get('featDescription', [""])[0]
            
            # Find Faction
            faction_data = factions_map.get(f_guid, {"name": "Unknown", "color": "#000000", "icon": ""})
            
            # Find Army (Subfaction) using the same logic as ArmyData.Cards
            # 1. First check if explicitly in includedCardIds
            army_data = None
            matched_armies = []  # Can match multiple armies
            
            if f_guid in armies_by_faction:
                for army in armies_by_faction[f_guid]:
                    # Check if in includedCardIds
                    if c_guid in army['includedCardIds']:
                        army_info = {
                            "name": army['name'],
                            "guid": army['guid'],
                            "icon": army['icon'],
                            "color": army['color']
                        }
                        matched_armies.append(army_info)
                        continue
                    
                    # Skip unlimited armies for now (they include everything)
                    if army.get('isUnlimited'):
                        continue
                    
                    # Check if card has keywords matching army keywords
                    army_keywords = set(army.get('includedKeywordsIds', []))
                    if army_keywords and card_keywords and (army_keywords & card_keywords):
                        army_info = {
                            "name": army['name'],
                            "guid": army['guid'],
                            "icon": army['icon'],
                            "color": army['color']
                        }
                        matched_armies.append(army_info)
            
            # Use first matched army as primary (for backward compatibility)
            if matched_armies:
                army_data = matched_armies[0]
            
            warcasters_list.append({
                "name": wc_name,
                "faction": faction_data,
                "army": army_data, # Primary subfaction
                "armies": matched_armies,  # All matching armies
                "feat_name": feat_name,
                "feat_description": feat_desc,
                # "portrait": ... (will resolve later or client side)
            })


    # 3. Extract Spells using spellCards mapping
    print("Extracting Spells...")
    spells_list = []
    raw_spells = data.get('spells', [])
    raw_spell_cards = data.get('spellCards', [])
    
    # Target durations: Upkeep, Round, Turn
    valid_durations = ["up", "rnd", "turn"]
    
    # Build spell -> spellCard mappings
    spell_to_spell_cards = {}  # spell_guid -> [spellCard data]
    for spell_card in raw_spell_cards:
        spell_id = spell_card.get('spellId')
        if spell_id:
            if spell_id not in spell_to_spell_cards:
                spell_to_spell_cards[spell_id] = []
            spell_to_spell_cards[spell_id].append(spell_card)
    
    for spell in raw_spells:
        dur = spell.get('statDUR', "").lower().strip()
        is_valid = any(dur.startswith(v) for v in valid_durations)
        
        if is_valid:
            s_guid = spell.get('guidStr')
            name = spell.get('name', ["Unknown"])[0]
            desc = spell.get('description', [""])[0]
            
            # Get factions and armies from spellCards
            owners_factions = []
            owners_armies = []
            
            if s_guid in spell_to_spell_cards:
                for spell_card in spell_to_spell_cards[s_guid]:
                    # Get faction
                    f_guid = spell_card.get('factionId')
                    if f_guid and f_guid in factions_map:
                        faction_data = factions_map[f_guid]
                        # Add faction if not already present
                        if not any(f['guid'] == faction_data['guid'] for f in owners_factions):
                            owners_factions.append(faction_data)
                    
                    # Get army (subfaction)
                    a_guid = spell_card.get('armyId')
                    if a_guid and a_guid in armies_map:
                        army_data = {
                            "name": armies_map[a_guid]['name'],
                            "guid": armies_map[a_guid]['guid'],
                            "icon": armies_map[a_guid]['icon'],
                            "color": armies_map[a_guid]['color'],
                            "factionId": armies_map[a_guid]['factionId']
                        }
                        # Add army if not already present
                        if not any(a['guid'] == army_data['guid'] for a in owners_armies):
                            owners_armies.append(army_data)
            
            # If no specific owner found, use fallback logic from cards
            if not owners_factions and s_guid in spell_owners:
                for card_guid in spell_owners[s_guid]:
                    f_guid = card_faction_map.get(card_guid)
                    if f_guid and f_guid in factions_map:
                        faction_data = factions_map[f_guid]
                        if not any(f['guid'] == faction_data['guid'] for f in owners_factions):
                            owners_factions.append(faction_data)
            
            # If still no owners, label as Generic
            if not owners_factions:
                owners_factions.append({"name": "Generic", "guid": "", "color": "#808080", "icon": ""})
            
            spells_list.append({
                "name": name,
                "duration": spell.get('statDUR', ""),
                "description": desc,
                "factions": owners_factions,
                "armies": owners_armies  # Subfactions
            })

    # 4. Extract Image Library and Categorize
    print("Scanning Images...")
    images_categorized = {
        "icons": [],
        "factions": [],
        "portraits": [],
        "other": []
    }
    
    def add_image(full_path):
        rel_path = os.path.relpath(full_path, ".").replace("\\", "/")
        lower_path = rel_path.lower()
        
        if "media/icons" in lower_path:
            images_categorized["icons"].append(rel_path)
        elif "media/factions" in lower_path:
            images_categorized["factions"].append(rel_path)
        elif "media/portraits" in lower_path:
            images_categorized["portraits"].append(rel_path)
        else:
            images_categorized["other"].append(rel_path)

    # Scan Warmachine Data
    for root, dirs, files in os.walk(MEDIA_DIR):
        for file in files:
            if file.lower().endswith(('.png', '.jpg', '.jpeg')):
                add_image(os.path.join(root, file))
                
    # Scan Custom Images
    if os.path.exists(CUSTOM_DIR):
        for root, dirs, files in os.walk(CUSTOM_DIR):
            for file in files:
                if file.lower().endswith(('.png', '.jpg', '.jpeg')):
                    # These generally go to prominent tokens, but add to 'other' or 'icons' to be safe
                    # Actually user wants them accessible? "let people ... arbitrarily find ... everything in ... Icons, Factions, Portraits"
                    # User didn't ask for custom_images to be browseable in a tab, just used for Prominent.
                    # But adding them to 'icons' or 'other' won't hurt.
                    full_path = os.path.join(root, file)
                    rel_path = os.path.relpath(full_path, ".").replace("\\", "/")
                    images_categorized["icons"].append(rel_path) # Treat as icons

    # Sort lists
    for key in images_categorized:
        images_categorized[key].sort()

    # 5. Prominent Tokens (States/Effects)
    print("Processing Prominent Tokens...")
    prominent = PROMINENT_TOKENS

    # 6. Match Warcaster Portraits
    print("Matching Portraits...")
    for wc in warcasters_list:
        # Simple name matching
        wc_clean = wc['name'].lower().replace(" ", "").replace("'", "").replace("-", "")
        best_match = ""
        
        for path in images_categorized["portraits"]:
            # Path ex: "warmachine_data/Media/Media/Portraits/portrait cygnar commander coleman stryker.png"
            # Filename: "portrait cygnar commander coleman stryker.png"
            filename = os.path.basename(path).lower().replace(" ", "").replace("'", "").replace("-", "")
            if wc_clean in filename:
                best_match = path
                break
        
        wc['portrait'] = best_match

    # Construct Final Data
    # Also export armies list for frontend use
    armies_list = [
        {
            "name": army['name'],
            "guid": army['guid'],
            "factionId": army['factionId'],
            "icon": army['icon'],
            "color": army['color'],
            "isUnlimited": army.get('isUnlimited', False)
        }
        for army in armies_map.values()
    ]
    
    site_data = {
        "factions": factions_list,
        "armies": armies_list,
        "spells": spells_list,
        "warcasters": warcasters_list,
        "images": images_categorized, # Now an object with categories
        "prominent": prominent
    }

    print(f"Found {len(factions_list)} factions.")
    print(f"Found {len(spells_list)} relevant spells.")
    print(f"Found {len(warcasters_list)} warcasters.")
    print(f"Found {len(images_categorized['icons'])} icons.")
    print(f"Found {len(images_categorized['factions'])} faction symbols.")
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(site_data, f, indent=2)
    
    print(f"Successfully generated {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
