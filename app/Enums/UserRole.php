<?php

namespace App\Enums;

enum UserRole: string
{
    case ADMIN = 'admin';
    case HEAD = 'head';
    case STAFF = 'staff';
}
