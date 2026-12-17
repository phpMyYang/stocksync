<?php

namespace App\Enums;

enum ProductType: string
{
    case OFFICE_SUPPLY = 'office_supply';
    case SCHOOL_SUPPLY_SALE = 'school_supply_sale';
    case FREE_STUDENT_KIT = 'free_student_kit';
}
