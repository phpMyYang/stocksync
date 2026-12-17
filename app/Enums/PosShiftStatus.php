<?php

namespace App\Enums;

enum PosShiftStatus: string
{
    case OPEN = 'open';
    case CLOSED = 'closed';
    case VERIFIED = 'verified';
}
