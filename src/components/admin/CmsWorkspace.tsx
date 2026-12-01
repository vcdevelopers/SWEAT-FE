import * as React from "react";
import { Film, Image, Layers, Music, Plus, RefreshCw, Sparkles, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { PageBody, PageHeader, KpiTile } from "@/components/enterprise/Page";
import { Button } from "@/components/ui/button";
import { CMSBranchOption, cmsApi } from "@/api/endpoints/cmsApi";
import { CMSBanner, CMSMediaAsset, ProgramCategoryMedia } from "@/types/cms";

import { BannersTab } from "./cms/BannersTab";
import { BannerFormModal } from "./cms/BannerFormModal";
import { CategoriesTab } from "./cms/CategoriesTab";
import { CategoryFormModal } from "./cms/CategoryFormModal";
import { ConfirmDeleteDialog } from "./cms/ConfirmDeleteDialog";
import { MediaAssetFormModal } from "./cms/MediaAssetFormModal";
import { MediaLibraryTab } from "./cms/MediaLibraryTab";
import { MediaPreviewModal, PreviewMediaTarget } from "./cms/MediaPreviewModal";

function getErrorMessage(err: unknown, fallback: string): string {
  const apiErr = err as { response?: { data?: { detail?: string; error?: string } } };
  return apiErr?.response?.data?.detail || apiErr?.response?.data?.error || fallback;
}

const EMPTY_BANNER_FORM: Partial<CMSBanner> = {
  title: "",
  subtitle: "",
  branch: null,
  placement: "HOME_HERO",
  media_type: "IMAGE",
  media_url: "",
  thumbnail_url: "",
  link_type: "NONE",
  link_target: "",
  display_order: 1,
  is_active: true,
  start_date: null,
  end_date: null,
};

const EMPTY_MEDIA_FORM: Partial<CMSMediaAsset> = {
  title: "",
  description: "",
  media_type: "IMAGE",
  media_url: "",
  thumbnail_url: "",
  tags: [],
};

export function CmsWorkspace() {
  const [activeTab, setActiveTab] = React.useState<"banners" | "categories" | "media">("banners");
  const [loading, setLoading] = React.useState(true);

  const [banners, setBanners] = React.useState<CMSBanner[]>([]);
  const [categories, setCategories] = React.useState<ProgramCategoryMedia[]>([]);
  const [mediaAssets, setMediaAssets] = React.useState<CMSMediaAsset[]>([]);
  const [branches, setBranches] = React.useState<CMSBranchOption[]>([]);

  const [mediaTypeFilter, setMediaTypeFilter] = React.useState<string>("ALL");
  const [mediaSearch, setMediaSearch] = React.useState<string>("");

  const [bannerModalOpen, setBannerModalOpen] = React.useState(false);
  const [editingBanner, setEditingBanner] = React.useState<CMSBanner | null>(null);
  const [bannerForm, setBannerForm] = React.useState<Partial<CMSBanner>>(EMPTY_BANNER_FORM);

  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<ProgramCategoryMedia | null>(null);

  const [mediaModalOpen, setMediaModalOpen] = React.useState(false);
  const [editingMedia, setEditingMedia] = React.useState<CMSMediaAsset | null>(null);
  const [mediaForm, setMediaForm] = React.useState<Partial<CMSMediaAsset>>(EMPTY_MEDIA_FORM);

  const [previewMediaUrl, setPreviewMediaUrl] = React.useState<PreviewMediaTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: "banner" | "media";
    id: string;
    title: string;
  } | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      const [bannersRes, catsRes, mediaRes, branchesRes] = await Promise.all([
        cmsApi.getBanners(),
        cmsApi.getCategories(),
        cmsApi.getMediaAssets(),
        cmsApi.getBranches().catch(() => [] as CMSBranchOption[]),
      ]);
      setBanners(bannersRes);
      setCategories(catsRes);
      setMediaAssets(mediaRes);
      setBranches(branchesRes);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to load CMS content"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Banner Actions ---
  const handleOpenBannerModal = (banner?: CMSBanner) => {
    if (banner) {
      setEditingBanner(banner);
      setBannerForm({ ...banner });
    } else {
      setEditingBanner(null);
      setBannerForm({ ...EMPTY_BANNER_FORM, display_order: banners.length + 1 });
    }
    setBannerModalOpen(true);
  };

  const handleSaveBanner = async () => {
    if (!bannerForm.title?.trim()) {
      toast.error("Please enter a banner title");
      return;
    }
    if (!bannerForm.media_url?.trim()) {
      toast.error("Please provide an image or video URL");
      return;
    }
    try {
      if (editingBanner) {
        await cmsApi.updateBanner(editingBanner.id, bannerForm);
        toast.success("Banner updated successfully");
      } else {
        await cmsApi.createBanner(bannerForm);
        toast.success("Banner created successfully");
      }
      setBannerModalOpen(false);
      loadData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save banner"));
    }
  };

  const handleToggleBannerActive = async (banner: CMSBanner) => {
    try {
      await cmsApi.updateBanner(banner.id, { is_active: !banner.is_active });
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, is_active: !b.is_active } : b))
      );
      toast.success(`Banner ${!banner.is_active ? "activated" : "deactivated"}`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    }
  };

  const handleMoveBannerOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIdx, 0, moved);
    const items = reordered.map((item, idx) => ({ id: item.id, display_order: idx + 1 }));
    setBanners(reordered.map((item, idx) => ({ ...item, display_order: idx + 1 })));
    try {
      await cmsApi.reorderBanners(items);
      toast.success("Banner order updated");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to reorder banners"));
      loadData();
    }
  };

  // --- Category Actions ---
  const handleSaveCategory = async () => {
    if (!editingCategory) return;
    try {
      await cmsApi.updateCategoryMedia(editingCategory.id, editingCategory);
      toast.success(`${editingCategory.category_name} assets updated successfully`);
      setCategoryModalOpen(false);
      loadData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update category media"));
    }
  };

  const handleSyncCategories = async () => {
    try {
      const res = await cmsApi.syncCategories();
      toast.success(`Categories synced: ${res.created_count || 0} new added`);
      loadData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to sync categories"));
    }
  };

  // --- Media Library Actions ---
  const handleOpenMediaModal = (asset?: CMSMediaAsset) => {
    if (asset) {
      setEditingMedia(asset);
      setMediaForm({ ...asset });
    } else {
      setEditingMedia(null);
      setMediaForm(EMPTY_MEDIA_FORM);
    }
    setMediaModalOpen(true);
  };

  const handleSaveMedia = async () => {
    if (!mediaForm.title?.trim()) {
      toast.error("Please enter asset title");
      return;
    }
    if (!mediaForm.media_url?.trim()) {
      toast.error("Please provide a media file or URL");
      return;
    }
    try {
      if (editingMedia) {
        await cmsApi.updateMediaAsset(editingMedia.id, mediaForm);
        toast.success("Media asset updated");
      } else {
        await cmsApi.createMediaAsset(mediaForm);
        toast.success("Media asset saved to library");
      }
      setMediaModalOpen(false);
      loadData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save media asset"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === "banner") {
        await cmsApi.deleteBanner(deleteTarget.id);
        toast.success("Banner deleted");
      } else {
        await cmsApi.deleteMediaAsset(deleteTarget.id);
        toast.success("Media asset deleted");
      }
      setDeleteTarget(null);
      loadData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete item"));
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("URL copied to clipboard");
  };

  const filteredMedia = React.useMemo(() => {
    return mediaAssets.filter((m) => {
      const matchesType = mediaTypeFilter === "ALL" || m.media_type === mediaTypeFilter;
      const matchesSearch =
        !mediaSearch.trim() ||
        m.title.toLowerCase().includes(mediaSearch.toLowerCase()) ||
        (m.description && m.description.toLowerCase().includes(mediaSearch.toLowerCase()));
      return matchesType && matchesSearch;
    });
  }, [mediaAssets, mediaTypeFilter, mediaSearch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content Management System (CMS)"
        description="Curate hero banners, visual category identities (Pilates, Bootcamp), and app audio/video assets."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
              <RefreshCw className={cn("w-4 h-4 mr-1.5", loading && "animate-spin")} />
              Refresh
            </Button>
            {activeTab === "banners" && (
              <Button size="sm" onClick={() => handleOpenBannerModal()} className="bg-primary text-primary-foreground">
                <Plus className="w-4 h-4 mr-1.5" />
                Add Banner
              </Button>
            )}
            {activeTab === "categories" && (
              <Button size="sm" variant="outline" onClick={handleSyncCategories}>
                <Sparkles className="w-4 h-4 mr-1.5 text-amber-500" />
                Sync Categories
              </Button>
            )}
            {activeTab === "media" && (
              <Button size="sm" onClick={() => handleOpenMediaModal()} className="bg-primary text-primary-foreground">
                <UploadCloud className="w-4 h-4 mr-1.5" />
                Upload Asset
              </Button>
            )}
          </div>
        }
      />

      <PageBody>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <KpiTile
            title="Active Home Banners"
            value={banners.filter((b) => b.is_active).length.toString()}
            subtitle={`${banners.length} total banners configured`}
            icon={<Image className="w-4 h-4 text-primary" />}
          />
          <KpiTile
            title="Program Categories"
            value={categories.length.toString()}
            subtitle="Pilates, Bootcamp & Core Disciplines"
            icon={<Layers className="w-4 h-4 text-emerald-500" />}
          />
          <KpiTile
            title="Video Clips & Teasers"
            value={mediaAssets.filter((m) => m.media_type === "VIDEO").length.toString()}
            subtitle="Trailers & Exercise form guides"
            icon={<Film className="w-4 h-4 text-purple-500" />}
          />
          <KpiTile
            title="Audio Tracks"
            value={mediaAssets.filter((m) => m.media_type === "AUDIO").length.toString()}
            subtitle="Workout beats & guided meditation"
            icon={<Music className="w-4 h-4 text-amber-500" />}
          />
        </div>

        <div className="flex items-center gap-2 border-b border-border pb-3 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("banners")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              activeTab === "banners" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Image className="w-4 h-4" />
            Home Screen Banners ({banners.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              activeTab === "categories" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Layers className="w-4 h-4" />
            Program Categories & Media ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("media")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              activeTab === "media" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Film className="w-4 h-4" />
            Media Library (Audio/Video/Image) ({mediaAssets.length})
          </button>
        </div>

        {activeTab === "banners" && (
          <BannersTab
            banners={banners}
            onCreate={() => handleOpenBannerModal()}
            onEdit={handleOpenBannerModal}
            onDelete={(b) => setDeleteTarget({ kind: "banner", id: b.id, title: b.title })}
            onToggleActive={handleToggleBannerActive}
            onMoveOrder={handleMoveBannerOrder}
            onPreview={setPreviewMediaUrl}
          />
        )}

        {activeTab === "categories" && (
          <CategoriesTab
            categories={categories}
            onSync={handleSyncCategories}
            onEdit={(cat) => {
              setEditingCategory(cat);
              setCategoryModalOpen(true);
            }}
            onPreview={setPreviewMediaUrl}
          />
        )}

        {activeTab === "media" && (
          <MediaLibraryTab
            assets={filteredMedia}
            typeFilter={mediaTypeFilter}
            search={mediaSearch}
            onTypeFilterChange={setMediaTypeFilter}
            onSearchChange={setMediaSearch}
            onCreate={() => handleOpenMediaModal()}
            onEdit={handleOpenMediaModal}
            onDelete={(m) => setDeleteTarget({ kind: "media", id: m.id, title: m.title })}
            onCopyUrl={copyToClipboard}
            onPreview={setPreviewMediaUrl}
          />
        )}
      </PageBody>

      <BannerFormModal
        open={bannerModalOpen}
        editing={editingBanner}
        form={bannerForm}
        branches={branches}
        onChange={setBannerForm}
        onClose={() => setBannerModalOpen(false)}
        onSave={handleSaveBanner}
      />

      <CategoryFormModal
        open={categoryModalOpen}
        category={editingCategory}
        onChange={setEditingCategory}
        onClose={() => setCategoryModalOpen(false)}
        onSave={handleSaveCategory}
      />

      <MediaAssetFormModal
        open={mediaModalOpen}
        editing={editingMedia}
        form={mediaForm}
        onChange={setMediaForm}
        onClose={() => setMediaModalOpen(false)}
        onSave={handleSaveMedia}
      />

      <MediaPreviewModal target={previewMediaUrl} onClose={() => setPreviewMediaUrl(null)} />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.kind === "banner" ? "Banner" : "Media Asset"}?`}
        description={`Are you sure you want to delete "${deleteTarget?.title || ""}"? This action cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
