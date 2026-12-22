<?php

namespace App\Http\Controllers;

use App\Services\GlobalSearchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function __invoke(Request $request, GlobalSearchService $searchService): JsonResponse
    {
        $query = trim($request->string('q')->toString());

        if (mb_strlen($query) < 2) {
            return response()->json([
                'query' => $query,
                'groups' => [],
            ]);
        }

        $groups = $searchService->search($request->user(), $query);

        return response()->json([
            'query' => $query,
            'groups' => $groups,
        ]);
    }
}
