Feature: Resolve a contact of the player

  Scenario Outline: A hazard or a hunter kills the player
    When I run "resolve_contact" with:
      | material   |
      | <material> |
    Then the output is "perished":
      | cause      |
      | <material> |

    Examples:
      | material |
      | hazard   |
      | hunter   |

  Scenario: A rolling eye kills the player
    When I run "resolve_contact" with:
      | material |
      | eye      |
    Then the output is "perished":
      | cause |
      | eye   |

  Scenario: A wall spider kills the player
    When I run "resolve_contact" with:
      | material |
      | spider   |
    Then the output is "perished":
      | cause  |
      | spider |

  Scenario: The Exit Threshold lets the player leave
    When I run "resolve_contact" with:
      | material |
      | exit     |
    Then the output is "escaped":
      | material |
      | exit     |

  Scenario Outline: Stone and moss are safe footing
    When I run "resolve_contact" with:
      | material   |
      | <material> |
    Then the output is "footing":
      | material   |
      | <material> |

    Examples:
      | material |
      | stone    |
      | moss     |

  Scenario Outline: A contact that breaks a rule is rejected
    When I run "resolve_contact" with:
      | material   |
      | <material> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition       | material |
      | enum     | contact_material | water    |
      | required | contact          |          |

  Scenario Outline: An answer needs its material
    When I check a "<definition>" with:
      | material |
      |          |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition |
      | escaped    |
      | footing    |

  Scenario: A death needs its cause
    When I check a "perished" with:
      | cause |
      |       |
    Then the value is rejected by "required" of "perished"
