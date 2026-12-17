<?php

namespace App\Enums;

enum PosSaleStatus: string
{
    case COMPLETED = 'completed';
    case VOIDED = 'voided';
}
