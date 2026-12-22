<?php

namespace App\Providers;

use App\Models\PersonalAccessToken;
use App\Services\NotificationCenterService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        NotificationCenterService::registerModelHooks();

        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        Model::shouldBeStrict(! app()->isProduction());
    }
}
