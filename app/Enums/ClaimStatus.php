<?php

namespace App\Enums;

enum ClaimStatus: string
{
    case UNCLAIMED = 'unclaimed';
    case PARTIAL = 'partial';
    case CLAIMED = 'claimed';
}
