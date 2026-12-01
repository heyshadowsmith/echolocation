Feature: Aim and act with the keys and the pads

  Scenario Outline: The arrow keys aim the way they point
    When I run "key_aim" with:
      | left   | right   | up   | down   |
      | <left> | <right> | <up> | <down> |
    Then the output is "aim":
      | x   | y   |
      | <x> | <y> |

    Examples:
      | left  | right | up    | down  | x  | y  |
      | false | true  | false | false | 1  | 0  |
      | true  | false | true  | false | -1 | -1 |
      | true  | true  | false | true  | 0  | 1  |

  Scenario Outline: No key, or opposite keys, do not aim
    When I run "key_aim" with:
      | left   | right   | up   | down   |
      | <left> | <right> | <up> | <down> |
    Then the output is "no_aim":
      | x | y |
      | 0 | 0 |

    Examples:
      | left  | right | up    | down  |
      | false | false | false | false |
      | true  | true  | true  | true  |

  Scenario: The keys need each arrow
    When I run "key_aim" with:
      | left |
      | true |
    Then the input is rejected by "required" of "key_aim_request"

  Scenario Outline: The pull aims first, and else the drag
    When I run "pad_aim" with:
      | aim_x   | aim_y   | move_x   | move_y   |
      | <aim_x> | <aim_y> | <move_x> | <move_y> |
    Then the output is "aim":
      | x   | y   |
      | <x> | <y> |

    Examples:
      | aim_x | aim_y | move_x | move_y | x     | y    |
      | 0.25  | 0     | 0.5    | 0      | 0.25  | 0    |
      | 0     | -0.5  | 0      | 0      | 0     | -0.5 |
      | 0.125 | 0     | 0.5    | 0      | 0.5   | 0    |
      | 0     | 0     | -0.375 | 0      | -0.375| 0    |

  Scenario Outline: A small pull and a small drag do not aim
    When I run "pad_aim" with:
      | aim_x   | aim_y | move_x   | move_y |
      | <aim_x> | 0     | <move_x> | 0      |
    Then the output is "no_aim":
      | x | y |
      | 0 | 0 |

    Examples:
      | aim_x | move_x |
      | 0     | 0      |
      | 0.125 | 0.25   |

  Scenario: The pads need each part
    When I run "pad_aim" with:
      | aim_x |
      | 0     |
    Then the input is rejected by "required" of "stick_request"

  Scenario Outline: The keys jump and pulse, and F gives the up keys to the aim
    When I run "map_keys" with:
      | aiming   | jump_key   | space   | e   |
      | <aiming> | <jump_key> | <space> | <e> |
    Then the output is "keys":
      | jump   | pulse   |
      | <jump> | <pulse> |

    Examples:
      | aiming | jump_key | space | e     | jump  | pulse |
      | false  | true     | false | false | true  | false |
      | false  | false    | true  | false | false | true  |
      | false  | false    | false | true  | false | true  |
      | true   | true     | true  | false | true  | false |
      | true   | true     | false | false | false | false |
      | true   | false    | false | true  | false | true  |

  Scenario: The keys request needs each key
    When I run "map_keys" with:
      | aiming |
      | true   |
    Then the input is rejected by "required" of "keys_request"

  Scenario: The keys need a jump and a pulse
    When I check a "keys" with:
      | jump |
      | true |
    Then the value is rejected by "required" of "keys"
