import { AnalyticsModel } from '../models/analytics.model.js';

const toNumber = (value) => Number(value) || 0;

const toTopListing = (countKey) => (row) => ({
  listingId: row.listing_id,
  title: row.title,
  area: row.area,
  pricePerPerson: toNumber(row.price_per_person),
  [countKey]: toNumber(row.total),
});

export const AnalyticsService = {
  async getSummary() {
    const [stats, areas, byViews, byWishlist] = await Promise.all([
      AnalyticsModel.getListingStats(),
      AnalyticsModel.getAreaStats(),
      AnalyticsModel.getTopByMetric('view_count'),
      AnalyticsModel.getTopByMetric('wishlist_count'),
    ]);

    return {
      totalListings: toNumber(stats.total_listings),
      apartmentCount: toNumber(stats.apartment_count),
      roomShareCount: toNumber(stats.room_share_count),
      availableCount: toNumber(stats.available_count),
      womenOnlyCount: toNumber(stats.women_only_count),
      avgRent: toNumber(stats.avg_rent),
      minRent: toNumber(stats.min_rent),
      maxRent: toNumber(stats.max_rent),
      areaStats: areas.map((row) => ({
        area: row.area,
        count: toNumber(row.count),
        avgPrice: toNumber(row.avg_price),
        minPrice: toNumber(row.min_price),
        maxPrice: toNumber(row.max_price),
      })),
      topByViews: byViews.map(toTopListing('viewCount')),
      topByWishlist: byWishlist.map(toTopListing('wishlistCount')),
    };
  },
};
