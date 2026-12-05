Feature: The ink signature of a material

  Scenario Outline: Only the ink of moss does not reflect
    When I run "ink_signature" with:
      | material   |
      | <material> |
    Then the output is "ink":
      | reflects   |
      | <reflects> |

    Examples:
      | material | reflects |
      | stone    | true     |
      | moss     | false    |
      | hazard   | true     |
      | chime    | true     |
      | exit     | true     |

  Scenario Outline: An ink request that breaks a rule is rejected
    When I run "ink_signature" with:
      | material   |
      | <material> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule | definition | material |
      | enum | material   | glass    |

  Scenario Outline: An ink needs a color in hexadecimal
    When I check an "ink" with:
      | color   | reflects |
      | <color> | true     |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | color |
      | pattern | color      | white |

  Scenario Outline: Only the ink of crystal lasts
    When I run "ink_signature" with:
      | material   |
      | <material> |
    Then the output is "ink":
      | lasting   |
      | <lasting> |

    Examples:
      | material | lasting |
      | crystal  | true    |
      | stone    | false   |
      | hollow   | false   |

  Scenario Outline: A crumbling surface shows in the ink of crumble
    When I run "paint_surface" with:
      | material   | crumbles   |
      | <material> | <crumbles> |
    Then the output is "paint":
      | material |
      | <paint>  |

    Examples:
      | material | crumbles | paint   |
      | stone    | true     | crumble |
      | moss     | true     | crumble |
      | stone    | false    | stone   |
      | hollow   | false    | hollow  |

  Scenario: The ink of crumble reflects and fades
    When I run "ink_signature" with:
      | material |
      | crumble  |
    Then the output is "ink":
      | reflects | lasting |
      | true     | false   |
