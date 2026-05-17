CHECKLIST_TEMPLATES = [
    {
        "id": "emergency_exit_blocked",
        "title": "Emergency exit blocked",
        "severity_if_failed": "critical",
        "search_queries": [
            "blocked emergency exit",
            "fire exit obstruction",
            "exit blocked by boxes",
        ],
        "positive_search_queries": [
            "clear emergency exit",
            "unobstructed fire exit",
            "exit path clear",
        ],
        "recommended_fix": "Clear all materials blocking emergency exits.",
    },
    {
        "id": "fire_extinguisher_blocked_or_missing",
        "title": "Fire extinguisher blocked or missing",
        "severity_if_failed": "critical",
        "search_queries": [
            "blocked fire extinguisher",
            "fire extinguisher not visible",
            "materials stored in front of extinguisher",
        ],
        "positive_search_queries": [
            "fire extinguisher visible on wall",
            "unobstructed fire extinguisher",
            "fire extinguisher sign visible",
        ],
        "recommended_fix": "Keep fire extinguishers visible, mounted, labeled, and unobstructed.",
    },
    {
        "id": "electrical_panel_blocked",
        "title": "Electrical panel blocked",
        "severity_if_failed": "high",
        "search_queries": [
            "blocked electrical panel",
            "boxes in front of breaker panel",
            "electrical cabinet obstructed",
        ],
        "positive_search_queries": [
            "electrical panel clear access",
            "breaker panel unobstructed",
            "electrical cabinet accessible",
        ],
        "recommended_fix": "Maintain clear access around electrical panels and breaker cabinets.",
    },
    {
        "id": "aisle_blocked",
        "title": "Aisle blocked",
        "severity_if_failed": "high",
        "search_queries": [
            "blocked warehouse aisle",
            "walkway obstruction",
            "pallets blocking aisle",
        ],
        "positive_search_queries": [
            "clear warehouse aisle",
            "walkway clear",
            "wide unobstructed aisle",
        ],
        "recommended_fix": "Remove pallets, boxes, and equipment from required travel aisles.",
    },
    {
        "id": "unsafe_stacking_or_clutter",
        "title": "Unsafe stacking or clutter",
        "severity_if_failed": "medium",
        "search_queries": [
            "unsafe stacked boxes",
            "unstable pallet stacking",
            "warehouse clutter hazard",
        ],
        "positive_search_queries": [
            "neatly stacked pallets",
            "organized storage area",
            "clear floor free of clutter",
        ],
        "recommended_fix": "Restack materials securely and remove clutter from work areas.",
    },
]
