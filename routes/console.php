<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('stocksync:purge-recycle-bin')->daily();
Schedule::command('stocksync:auto-backup --keep=7')->dailyAt('02:00');
Schedule::command('stocksync:prune-notifications --days=90 --unread-days=180')->weeklyOn(0, '03:00');
