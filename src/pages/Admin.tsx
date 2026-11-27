import { useEffect, useRef, useState } from "react";
import {
  useSiteData,
  MorningTonicItem,
  MorningTonicPostItem,
  BlogPostItem,
  UpcomingEventItem,
  LiveServiceItem,
  ExtraAnnouncementItem,
  ContactInfoCard,
  getYouTubeThumbnailUrl,
  getFormattedToday,
  getFormattedCurrentTime,
  extractMapEmbedUrl,
} from "@/lib/siteData";
import { ADMIN_CRED_KEY, isAdminLoggedIn, setAdminLoggedIn } from "@/lib/adminAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Sparkles,
  Church,
  Calendar,
  Megaphone,
  Lock,
  LogOut,
  Settings,
  ShieldCheck,
  Youtube,
  Link2,
  Phone,
  Heart,
  BookOpen,
  LayoutTemplate,
  FileText,
  Clock,
  PenTool,
} from "lucide-react";

interface AdminCredentials {
  username: string;
  password: string;
}

const getAdminCredentials = (): AdminCredentials => {
  try {
    const raw = localStorage.getItem(ADMIN_CRED_KEY);
    if (!raw) {
      return { username: "Admin", password: "Michaelishere777" };
    }
    const parsed = JSON.parse(raw);
    return {
      username: parsed.username || "Admin",
      password: parsed.password || "Michaelishere777",
    };
  } catch {
    return { username: "Admin", password: "Michaelishere777" };
  }
};

const saveAdminCredentials = (creds: AdminCredentials) => {
  localStorage.setItem(ADMIN_CRED_KEY, JSON.stringify(creds));
};

const Admin = () => {
  const { data, updateData, resetData } = useSiteData();
  const [draft, setDraft] = useState(data);
  const prevDataRef = useRef(JSON.stringify(data));
  const [isSaving, setIsSaving] = useState(false);

  // Sync draft with incoming remote server data if user hasn't started editing yet
  useEffect(() => {
    const nextSerialized = JSON.stringify(data);
    if (nextSerialized !== prevDataRef.current) {
      if (JSON.stringify(draft) === prevDataRef.current) {
        setDraft(data);
      }
      prevDataRef.current = nextSerialized;
    }
  }, [data, draft]);

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(isAdminLoggedIn);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  const hasUnsavedChanges = JSON.stringify(draft) !== JSON.stringify(data);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const creds = getAdminCredentials();
    if (
      loginUsername.trim() === creds.username &&
      loginPassword === creds.password
    ) {
      setAdminLoggedIn(true);
      setIsAuthenticated(true);
      setLoginPassword("");
      toast.success("Welcome back, Admin!");
    } else {
      toast.error("Invalid username or password.");
    }
  };

  const handleLogout = () => {
    setAdminLoggedIn(false);
    setIsAuthenticated(false);
    setLoginUsername("");
    setLoginPassword("");
    toast.info("Logged out of Admin Dashboard.");
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    const creds = getAdminCredentials();

    if (!currentPassword) {
      toast.error("Please enter your former password.");
      return;
    }

    if (currentPassword !== creds.password) {
      toast.error("Former password is incorrect.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    saveAdminCredentials({
      username: creds.username,
      password: newPassword,
    });

    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    toast.success("Password updated successfully!");
  };

  const handleSave = () => {
    setConfirmSaveOpen(true);
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    try {
      await updateData(draft);
      prevDataRef.current = JSON.stringify(draft);
      setConfirmSaveOpen(false);
      toast.success("Changes saved and published to the website!");
    } catch {
      setConfirmSaveOpen(false);
      toast.error(
        "Failed to save changes. Please try again or use a smaller image/URL."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to reset all sections back to their default content?")) {
      const defaults = await resetData();
      prevDataRef.current = JSON.stringify(defaults);
      setDraft(defaults);
      toast.success("All sections reset to default content.");
    }
  };

  const handleImageUpload = (file: File, onLoaded: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1000;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL("image/jpeg", 0.82);
          onLoaded(compressed);
        } else {
          onLoaded(reader.result as string);
        }
        toast.success("Thumbnail image loaded! Click 'Save Changes' to publish.");
      };
      img.onerror = () => {
        onLoaded(reader.result as string);
        toast.success("Thumbnail image loaded! Click 'Save Changes' to publish.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  // Morning Tonic Post helpers
  const updateTonicPost = (index: number, patch: Partial<MorningTonicPostItem>) => {
    const posts = [...(draft.morningTonic.posts || [])];
    posts[index] = { ...posts[index], ...patch };
    setDraft((prev) => ({
      ...prev,
      morningTonic: { ...prev.morningTonic, posts },
    }));
  };

  const addTonicPost = () => {
    const newId = `post-${Date.now()}`;
    const newPost: MorningTonicPostItem = {
      id: newId,
      title: "Daily Devotion — Read • Reflect • Pray",
      description: "Grow closer to God every day with Voice Angel Bride Tabernacle.",
      date: getFormattedToday(),
      image: "/morning-tonic-post.jpg",
    };
    setDraft((prev) => ({
      ...prev,
      morningTonic: {
        ...prev.morningTonic,
        posts: [...(prev.morningTonic.posts || []), newPost],
      },
    }));
    toast.success("New Daily Devotion post added! Edit its details below and click 'Save Changes'.");
    setTimeout(() => {
      document.getElementById(`admin-tonic-post-${newId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  };

  const removeTonicPost = (index: number) => {
    const posts = (draft.morningTonic.posts || []).filter((_, i) => i !== index);
    setDraft((prev) => ({
      ...prev,
      morningTonic: { ...prev.morningTonic, posts },
    }));
  };

  // Morning Tonic Telegram Play Card helpers
  const updateTonicItem = (index: number, patch: Partial<MorningTonicItem>) => {
    const items = [...draft.morningTonic.items];
    items[index] = { ...items[index], ...patch };
    setDraft({
      ...draft,
      morningTonic: { ...draft.morningTonic, items },
    });
  };

  const addTonicItem = () => {
    const newId = `tonic-${Date.now()}`;
    const newItem: MorningTonicItem = {
      id: newId,
      date: getFormattedToday(),
      preacher: "Rev. Michael Chuzie Chukwuezi",
      thumbnail: "/morning-tonic-telegram.jpg",
      link: "",
    };
    setDraft((prev) => ({
      ...prev,
      morningTonic: {
        ...prev.morningTonic,
        items: [...(prev.morningTonic.items || []), newItem],
      },
    }));
    toast.success("New Morning Tonic card added! Edit its details below and click 'Save Changes'.");
    setTimeout(() => {
      document.getElementById(`admin-tonic-${newId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  };

  const removeTonicItem = (index: number) => {
    const items = draft.morningTonic.items.filter((_, i) => i !== index);
    setDraft({
      ...draft,
      morningTonic: { ...draft.morningTonic, items },
    });
  };

  // Blog Post helpers
  const updateBlogPost = (index: number, patch: Partial<BlogPostItem>) => {
    const items = [...(draft.blog.items || [])];
    items[index] = { ...items[index], ...patch };
    setDraft((prev) => ({
      ...prev,
      blog: { ...prev.blog, items },
    }));
  };

  const addBlogPost = () => {
    const newId = `blog-${Date.now()}`;
    const newPost: BlogPostItem = {
      id: newId,
      title: "New Blog Post",
      content: "Share pastoral teachings, reflections, or church updates here...",
      thumbnail: "/Supernatural cloud.jpg",
      date: getFormattedToday(),
      timestamp: getFormattedCurrentTime(),
      signature: "",
    };
    setDraft((prev) => ({
      ...prev,
      blog: {
        ...prev.blog,
        items: [newPost, ...(prev.blog.items || [])],
      },
    }));
    toast.success("New blog post added! Edit its details and click 'Save Changes'.");
    setTimeout(() => {
      document.getElementById(`admin-blog-post-${newId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  };

  const removeBlogPost = (index: number) => {
    const items = (draft.blog.items || []).filter((_, i) => i !== index);
    setDraft((prev) => ({
      ...prev,
      blog: { ...prev.blog, items },
    }));
  };

  // Upcoming Events helpers
  const updateEventItem = (index: number, patch: Partial<UpcomingEventItem>) => {
    const items = [...draft.upcomingEvents.items];
    items[index] = { ...items[index], ...patch };
    setDraft({
      ...draft,
      upcomingEvents: { ...draft.upcomingEvents, items },
    });
  };

  const addEventItem = () => {
    const newEvent: UpcomingEventItem = {
      id: `event-${Date.now()}`,
      title: "New Church Event",
      date: "Upcoming Date",
      time: "10:00 AM",
      location: "Main Sanctuary",
      description: "Describe the upcoming gathering or service.",
      category: "Worship",
      recurring: false,
      image: "/Supernatural cloud.jpg",
    };
    setDraft({
      ...draft,
      upcomingEvents: {
        ...draft.upcomingEvents,
        items: [...draft.upcomingEvents.items, newEvent],
      },
    });
  };

  const removeEventItem = (index: number) => {
    const items = draft.upcomingEvents.items.filter((_, i) => i !== index);
    setDraft({
      ...draft,
      upcomingEvents: { ...draft.upcomingEvents, items },
    });
  };

  // Live Services on YouTube helpers
  const updateLiveServiceItem = (index: number, patch: Partial<LiveServiceItem>) => {
    const items = [...draft.liveServices.items];
    const nextItem = { ...items[index], ...patch };
    if (patch.videoUrl !== undefined) {
      const ytThumb = getYouTubeThumbnailUrl(patch.videoUrl);
      if (ytThumb) {
        nextItem.thumbnail = ytThumb;
      }
    }
    items[index] = nextItem;
    setDraft({
      ...draft,
      liveServices: { ...draft.liveServices, items },
    });
  };

  const addLiveServiceItem = () => {
    const newItem: LiveServiceItem = {
      id: `service-${Date.now()}`,
      title: "New YouTube Live Service",
      date: "Voice Angel Bride Tabernacle",
      duration: "Live Service",
      description: "Enter a short description of this message.",
      thumbnail: "/Supernatural cloud.jpg",
      videoUrl: "https://www.youtube.com/@voiceangelbridetabernacle",
    };
    setDraft({
      ...draft,
      liveServices: {
        ...draft.liveServices,
        items: [...draft.liveServices.items, newItem],
      },
    });
  };

  const removeLiveServiceItem = (index: number) => {
    const items = draft.liveServices.items.filter((_, i) => i !== index);
    setDraft({
      ...draft,
      liveServices: { ...draft.liveServices, items },
    });
  };

  // Extra Announcement Box helpers
  const addExtraAnnouncement = () => {
    const newId = `ann-${Date.now()}`;
    const newBox: ExtraAnnouncementItem = {
      id: newId,
      title: "Additional Notice",
      description: "Enter announcement details here...",
      thumbnail: "",
    };
    setDraft((prev) => ({
      ...prev,
      specialAnnouncement: {
        ...prev.specialAnnouncement,
        extraAnnouncements: [
          ...(prev.specialAnnouncement.extraAnnouncements || []),
          newBox,
        ],
      },
    }));
    toast.success("New announcement box added! Edit below and click 'Save Changes'.");
    setTimeout(() => {
      document.getElementById(`admin-extra-ann-${newId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  };

  const updateExtraAnnouncement = (
    index: number,
    patch: Partial<ExtraAnnouncementItem>
  ) => {
    const list = [...(draft.specialAnnouncement.extraAnnouncements || [])];
    list[index] = { ...list[index], ...patch };
    setDraft((prev) => ({
      ...prev,
      specialAnnouncement: {
        ...prev.specialAnnouncement,
        extraAnnouncements: list,
      },
    }));
  };

  const removeExtraAnnouncement = (index: number) => {
    const list = (draft.specialAnnouncement.extraAnnouncements || []).filter(
      (_, i) => i !== index
    );
    setDraft((prev) => ({
      ...prev,
      specialAnnouncement: {
        ...prev.specialAnnouncement,
        extraAnnouncements: list,
      },
    }));
  };

  // Contact Us card helper
  const updateContactCard = (index: number, patch: Partial<ContactInfoCard>) => {
    const cards = [...draft.contactUs.cards];
    cards[index] = { ...cards[index], ...patch };
    setDraft((prev) => ({
      ...prev,
      contactUs: { ...prev.contactUs, cards },
    }));
  };

  // Render Login Page when not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-muted/50 flex flex-col justify-center items-center px-4">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <Link to="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Website
              </Button>
            </Link>
          </div>

          <Card className="shadow-xl border-primary/20">
            <CardHeader className="text-center space-y-3 pb-6">
              <div className="flex flex-col items-center gap-3 mb-1">
                <img
                  src="/Logo.png"
                  alt="Voice Angel Bride Tabernacle Logo"
                  className="h-16 w-auto object-contain"
                />
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Secure Admin Access</span>
                </div>
              </div>
              <CardTitle className="text-2xl font-bold font-serif">
                Admin Portal Login
              </CardTitle>
              <CardDescription>
                Sign in with your administrator credentials to manage Voice Angel Bride Tabernacle.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="admin-username">Username</Label>
                  <Input
                    id="admin-username"
                    type="text"
                    placeholder="Enter username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    required
                    autoComplete="username"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="admin-password"
                      type={showLoginPassword ? "text" : "password"}
                      placeholder="Enter password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="btn-primary w-full py-3 text-base mt-2">
                  Sign In
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/50 pb-20">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-50 bg-background border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-0 min-h-16 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Link to="/">
              <Button variant="ghost" size="sm" className="gap-1.5 px-2 sm:px-3">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back to Website</span>
                <span className="sm:hidden">Site</span>
              </Button>
            </Link>
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center space-x-2">
              <img src="/Logo.png" alt="VABT Logo" className="h-7 sm:h-8 w-auto" />
              <h1 className="text-sm sm:text-lg font-bold">VABT Admin</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
                Unsaved changes
              </span>
            )}
            <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5 text-xs sm:text-sm">
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Reset Defaults</span>
              <span className="sm:hidden">Reset</span>
            </Button>
            <Button size="sm" onClick={handleSave} className="btn-primary py-1.5 sm:py-2 px-3 sm:px-4 text-xs sm:text-sm gap-1.5">
              <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Save Changes
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 px-2 sm:px-3 text-destructive hover:text-destructive text-xs sm:text-sm">
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Section Visibility Overview Bar */}
        <Card className="mb-8 border-primary/20">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Section Visibility Toggles</CardTitle>
            <CardDescription>
              Quickly show or hide sections on the public website. Remember to click "Save Changes" when done.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Live Services Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.liveServices.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Live Services</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.liveServices.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.liveServices.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      liveServices: { ...draft.liveServices, visible: checked },
                    })
                  }
                />
              </div>

              {/* Morning Tonic Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.morningTonic.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Morning Tonic</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.morningTonic.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.morningTonic.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      morningTonic: { ...draft.morningTonic, visible: checked },
                    })
                  }
                />
              </div>

              {/* Blog Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.blog.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Blog</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.blog.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.blog.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      blog: { ...draft.blog, visible: checked },
                    })
                  }
                />
              </div>

              {/* Tithes & Offerings Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.tithesAndOfferings.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Tithes & Offerings</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.tithesAndOfferings.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.tithesAndOfferings.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      tithesAndOfferings: { ...draft.tithesAndOfferings, visible: checked },
                    })
                  }
                />
              </div>

              {/* Upcoming Events Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.upcomingEvents.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Upcoming Events</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.upcomingEvents.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.upcomingEvents.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      upcomingEvents: { ...draft.upcomingEvents, visible: checked },
                    })
                  }
                />
              </div>

              {/* Special Announcement Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.specialAnnouncement.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Special Announcement</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.specialAnnouncement.visible ? "Popup active" : "Popup hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.specialAnnouncement.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      specialAnnouncement: { ...draft.specialAnnouncement, visible: checked },
                    })
                  }
                />
              </div>

              {/* Welcome Message Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.welcome.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Welcome Message</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.welcome.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.welcome.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      welcome: { ...draft.welcome, visible: checked },
                    })
                  }
                />
              </div>

              {/* About VABT Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.aboutVabt.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">About VABT</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.aboutVabt.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.aboutVabt.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      aboutVabt: { ...draft.aboutVabt, visible: checked },
                    })
                  }
                />
              </div>

              {/* Contact Us Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.contactUs.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Contact Us</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.contactUs.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.contactUs.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      contactUs: { ...draft.contactUs, visible: checked },
                    })
                  }
                />
              </div>

              {/* Footer Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border bg-background">
                <div className="flex items-center space-x-3">
                  {draft.footer.visible ? (
                    <Eye className="w-5 h-5 text-primary" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">Footer</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.footer.visible ? "Visible on site" : "Hidden"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={draft.footer.visible}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      footer: { ...draft.footer, visible: checked },
                    })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Section Editors */}
        <Tabs defaultValue="welcome" className="space-y-6">
          <TabsList className="flex flex-wrap gap-1 w-full h-auto p-1.5 bg-background border justify-start">
            <TabsTrigger value="welcome" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Heart className="w-4 h-4" />
              Welcome
            </TabsTrigger>
            <TabsTrigger value="live-services" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Youtube className="w-4 h-4" />
              Live Services
            </TabsTrigger>
            <TabsTrigger value="about-vabt" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <BookOpen className="w-4 h-4" />
              About VABT
            </TabsTrigger>
            <TabsTrigger value="morning-tonic" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Sparkles className="w-4 h-4" />
              Morning Tonic
            </TabsTrigger>
            <TabsTrigger value="blog" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <FileText className="w-4 h-4" />
              Blog
            </TabsTrigger>
            <TabsTrigger value="tithes" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Church className="w-4 h-4" />
              Tithes & Offerings
            </TabsTrigger>
            <TabsTrigger value="events" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Calendar className="w-4 h-4" />
              Upcoming Events
            </TabsTrigger>
            <TabsTrigger value="announcement" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Megaphone className="w-4 h-4" />
              Announcement
            </TabsTrigger>
            <TabsTrigger value="contact" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Phone className="w-4 h-4" />
              Contact Us
            </TabsTrigger>
            <TabsTrigger value="footer" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <LayoutTemplate className="w-4 h-4" />
              Footer
            </TabsTrigger>
            <TabsTrigger value="settings" className="py-2.5 px-3 gap-2 flex-1 min-w-[130px]">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* WELCOME MESSAGE EDITOR */}
          <TabsContent value="welcome" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Welcome Message Section</CardTitle>
                  <CardDescription>
                    Edit the featured video, pastor's welcome message, pastor details, and portrait photo.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="wm-visible">Section Visible</Label>
                  <Switch
                    id="wm-visible"
                    checked={draft.welcome.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        welcome: { ...draft.welcome, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Featured Video Settings */}
                <div className="p-4 rounded-xl border bg-muted/30 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="wm-video-visible" className="font-semibold">
                      Featured YouTube Video (Above Welcome Message)
                    </Label>
                    <Switch
                      id="wm-video-visible"
                      checked={draft.welcome.showFeaturedVideo}
                      onCheckedChange={(checked) =>
                        setDraft({
                          ...draft,
                          welcome: { ...draft.welcome, showFeaturedVideo: checked },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>YouTube Video Link or Embed URL</Label>
                    <Input
                      value={draft.welcome.featuredVideoUrl}
                      placeholder="https://youtu.be/... or https://www.youtube.com/embed/..."
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          welcome: { ...draft.welcome, featuredVideoUrl: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Pastor Welcome Content */}
                <div className="grid md:grid-cols-3 gap-6 items-start">
                  <div className="space-y-3">
                    <Label>Pastor Portrait Photo</Label>
                    <div className="h-56 rounded-xl overflow-hidden border bg-muted flex items-center justify-center">
                      {draft.welcome.pastorImage ? (
                        <img
                          src={draft.welcome.pastorImage}
                          alt={draft.welcome.pastorName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">No photo set</span>
                      )}
                    </div>
                    <Input
                      value={draft.welcome.pastorImage}
                      placeholder="/Pastor.jpg or https://..."
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          welcome: { ...draft.welcome, pastorImage: e.target.value },
                        })
                      }
                    />
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Pastor Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(file, (dataUrl) =>
                              setDraft({
                                ...draft,
                                welcome: { ...draft.welcome, pastorImage: dataUrl },
                              })
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="md:col-span-2 space-y-4">
                    <div className="space-y-2">
                      <Label>Section Heading</Label>
                      <Input
                        value={draft.welcome.heading}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            welcome: { ...draft.welcome, heading: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Welcome Paragraph 1</Label>
                      <Textarea
                        rows={3}
                        value={draft.welcome.paragraph1}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            welcome: { ...draft.welcome, paragraph1: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Welcome Paragraph 2</Label>
                      <Textarea
                        rows={3}
                        value={draft.welcome.paragraph2}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            welcome: { ...draft.welcome, paragraph2: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Pastor's Name</Label>
                        <Input
                          value={draft.welcome.pastorName}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              welcome: { ...draft.welcome, pastorName: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Title / Role</Label>
                        <Input
                          value={draft.welcome.pastorRole}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              welcome: { ...draft.welcome, pastorRole: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Button Label</Label>
                        <Input
                          value={draft.welcome.buttonText}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              welcome: { ...draft.welcome, buttonText: e.target.value },
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ABOUT VABT EDITOR */}
          <TabsContent value="about-vabt" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>About VABT Section</CardTitle>
                  <CardDescription>
                    Edit the church foundation, Seven Church Ages, mission statement, and End Time Revelation details.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="av-visible">Section Visible</Label>
                  <Switch
                    id="av-visible"
                    checked={draft.aboutVabt.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        aboutVabt: { ...draft.aboutVabt, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.aboutVabt.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          aboutVabt: { ...draft.aboutVabt, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Input
                      value={draft.aboutVabt.sectionSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          aboutVabt: { ...draft.aboutVabt, sectionSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 pt-4 border-t">
                  {/* Card 1: Our Foundation */}
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="space-y-1.5">
                        <Label>Foundation Heading</Label>
                        <Input
                          value={draft.aboutVabt.foundationTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                foundationTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Foundation Paragraph 1</Label>
                        <Textarea
                          rows={3}
                          value={draft.aboutVabt.foundationParagraph1}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                foundationParagraph1: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Foundation Paragraph 2</Label>
                        <Textarea
                          rows={3}
                          value={draft.aboutVabt.foundationParagraph2}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                foundationParagraph2: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Card 2: Our Mission */}
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="space-y-1.5">
                        <Label>Mission Heading</Label>
                        <Input
                          value={draft.aboutVabt.missionTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                missionTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Mission Paragraph 1</Label>
                        <Textarea
                          rows={3}
                          value={draft.aboutVabt.missionParagraph1}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                missionParagraph1: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Mission Paragraph 2</Label>
                        <Textarea
                          rows={3}
                          value={draft.aboutVabt.missionParagraph2}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                missionParagraph2: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Card 3: Seven Church Ages */}
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="space-y-1.5">
                        <Label>Seven Church Ages Heading</Label>
                        <Input
                          value={draft.aboutVabt.agesTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                agesTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Seven Church Ages Description</Label>
                        <Textarea
                          rows={4}
                          value={draft.aboutVabt.agesDescription}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                agesDescription: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Card 4: End Time Revelation */}
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="space-y-1.5">
                        <Label>End Time Revelation Heading</Label>
                        <Input
                          value={draft.aboutVabt.revelationTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                revelationTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>End Time Revelation Description</Label>
                        <Textarea
                          rows={3}
                          value={draft.aboutVabt.revelationDescription}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                revelationDescription: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Revelation Image URL or Upload</Label>
                        {draft.aboutVabt.revelationImage && (
                          <div className="h-36 rounded-lg overflow-hidden border bg-muted mb-2">
                            <img
                              src={draft.aboutVabt.revelationImage}
                              alt="End Time Revelation"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <Input
                          value={draft.aboutVabt.revelationImage}
                          placeholder="/william marrion branham.jpg or https://..."
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                revelationImage: e.target.value,
                              },
                            })
                          }
                        />
                        <label className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Revelation Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(file, (dataUrl) =>
                                  setDraft({
                                    ...draft,
                                    aboutVabt: {
                                      ...draft.aboutVabt,
                                      revelationImage: dataUrl,
                                    },
                                  })
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Special Salute to Apostle Joseph Coleman Card */}
                <Card className="border">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">Apostle Joseph Coleman Salute Card</h4>
                      <div className="flex items-center space-x-2">
                        <Label htmlFor="av-salute-visible">Show Card</Label>
                        <Switch
                          id="av-salute-visible"
                          checked={draft.aboutVabt.showSalute}
                          onCheckedChange={(checked) =>
                            setDraft({
                              ...draft,
                              aboutVabt: { ...draft.aboutVabt, showSalute: checked },
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-3 gap-4 items-start">
                      <div className="space-y-2">
                        <Label>Portrait Image</Label>
                        {draft.aboutVabt.saluteImage && (
                          <div className="h-44 rounded-lg overflow-hidden border bg-muted">
                            <img
                              src={draft.aboutVabt.saluteImage}
                              alt="Apostle Joseph Coleman"
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        )}
                        <Input
                          value={draft.aboutVabt.saluteImage}
                          placeholder="/joseph-coleman.jpg or https://..."
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              aboutVabt: {
                                ...draft.aboutVabt,
                                saluteImage: e.target.value,
                              },
                            })
                          }
                        />
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Portrait Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(file, (dataUrl) =>
                                  setDraft({
                                    ...draft,
                                    aboutVabt: {
                                      ...draft.aboutVabt,
                                      saluteImage: dataUrl,
                                    },
                                  })
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      <div className="md:col-span-2 space-y-3">
                        <div className="space-y-1.5">
                          <Label>Heading</Label>
                          <Input
                            value={draft.aboutVabt.saluteTitle}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                aboutVabt: {
                                  ...draft.aboutVabt,
                                  saluteTitle: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Salute Write-up</Label>
                          <Textarea
                            rows={5}
                            value={draft.aboutVabt.saluteDescription}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                aboutVabt: {
                                  ...draft.aboutVabt,
                                  saluteDescription: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 0. LIVE SERVICES ON YOUTUBE EDITOR */}
          <TabsContent value="live-services" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Live Services on YouTube</CardTitle>
                  <CardDescription>
                    Update YouTube video links, titles, details, and thumbnails. Pasting a YouTube link automatically updates the thumbnail.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="ls-visible">Section Visible</Label>
                  <Switch
                    id="ls-visible"
                    checked={draft.liveServices.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        liveServices: { ...draft.liveServices, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.liveServices.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          liveServices: { ...draft.liveServices, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Subheading</Label>
                    <Input
                      value={draft.liveServices.recentHeading}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          liveServices: { ...draft.liveServices, recentHeading: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Input
                      value={draft.liveServices.sectionSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          liveServices: { ...draft.liveServices, sectionSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <h3 className="font-semibold text-lg">YouTube Videos</h3>
                  <Button onClick={addLiveServiceItem} size="sm" className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add YouTube Video
                  </Button>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {draft.liveServices.items.map((item, index) => (
                    <Card key={item.id || index} className="overflow-hidden border">
                      <div className="relative h-44 bg-muted">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={() => removeLiveServiceItem(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <CardContent className="p-4 space-y-3">
                        <div className="space-y-1.5">
                          <Label className="flex items-center gap-1.5">
                            <Link2 className="w-3.5 h-3.5 text-primary" />
                            YouTube Link
                          </Label>
                          <Input
                            value={item.videoUrl}
                            placeholder="https://youtu.be/... or https://www.youtube.com/live/..."
                            onChange={(e) =>
                              updateLiveServiceItem(index, { videoUrl: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Video Title</Label>
                          <Input
                            value={item.title}
                            onChange={(e) =>
                              updateLiveServiceItem(index, { title: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label>Date / Label</Label>
                            <Input
                              value={item.date}
                              onChange={(e) =>
                                updateLiveServiceItem(index, { date: e.target.value })
                              }
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Service Type</Label>
                            <Input
                              value={item.duration}
                              onChange={(e) =>
                                updateLiveServiceItem(index, { duration: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Description</Label>
                          <Textarea
                            value={item.description}
                            onChange={(e) =>
                              updateLiveServiceItem(index, { description: e.target.value })
                            }
                            rows={2}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Thumbnail URL (auto-filled from YouTube link)</Label>
                          <Input
                            value={item.thumbnail}
                            onChange={(e) =>
                              updateLiveServiceItem(index, { thumbnail: e.target.value })
                            }
                          />
                          <label className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Custom Thumbnail</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (dataUrl) =>
                                    updateLiveServiceItem(index, { thumbnail: dataUrl })
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 1. MORNING TONIC EDITOR */}
          <TabsContent value="morning-tonic" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Morning Tonic &amp; Play from Telegram</CardTitle>
                  <CardDescription>
                    Manage the unified Morning Tonic section and Play from Telegram audio cards. (Daily Devotion Posts are managed in the Blog tab.)
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="mt-visible">Section Visible</Label>
                  <Switch
                    id="mt-visible"
                    checked={draft.morningTonic.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        morningTonic: { ...draft.morningTonic, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.morningTonic.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          morningTonic: { ...draft.morningTonic, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Input
                      value={draft.morningTonic.sectionSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          morningTonic: { ...draft.morningTonic, sectionSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Telegram Label</Label>
                    <Input
                      value={draft.morningTonic.telegramHeading || ""}
                      placeholder="Play from Telegram"
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          morningTonic: { ...draft.morningTonic, telegramHeading: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Play from Telegram Audio Cards Editor */}
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-lg">Play from Telegram Cards</h3>
                      <p className="text-xs text-muted-foreground">
                        Audio cards with preacher's name, stream link, Listen Now, and Share buttons.
                      </p>
                    </div>
                    <Button type="button" onClick={addTonicItem} size="sm" className="gap-2 w-full sm:w-auto">
                      <Plus className="w-4 h-4" />
                      Add Tonic Card
                    </Button>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {draft.morningTonic.items.map((item, index) => (
                    <Card
                      key={item.id || index}
                      id={`admin-tonic-${item.id || index}`}
                      className="overflow-hidden border"
                    >
                      <div className="relative aspect-[4/5] bg-muted">
                        <img
                          src={item.thumbnail}
                          alt={`Morning Tonic - ${item.preacher}`}
                          className="w-full h-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={() => removeTonicItem(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <CardContent className="p-4 space-y-4">
                        <div className="space-y-1.5">
                          <Label>Date</Label>
                          <div className="flex gap-2">
                            <Input
                              value={item.date || ""}
                              placeholder="e.g. November 10, 2026"
                              onChange={(e) => updateTonicItem(index, { date: e.target.value })}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateTonicItem(index, { date: getFormattedToday() })
                              }
                            >
                              Today
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Preacher's Name</Label>
                          <Input
                            type="text"
                            placeholder="Enter preacher's name"
                            value={item.preacher}
                            onChange={(e) =>
                              updateTonicItem(index, { preacher: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="flex items-center gap-1.5">
                            <Link2 className="w-3.5 h-3.5 text-primary" />
                            Audio / Stream Link
                          </Label>
                          <Input
                            type="url"
                            placeholder="https://... (.mp3, audio URL, or public t.me/channel/id)"
                            value={item.link || ""}
                            onChange={(e) =>
                              updateTonicItem(index, { link: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Thumbnail URL or Upload</Label>
                          <Input
                            value={item.thumbnail}
                            placeholder="/morning-tonic-telegram.jpg or https://..."
                            onChange={(e) => updateTonicItem(index, { thumbnail: e.target.value })}
                          />
                          <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Image File</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (dataUrl) =>
                                    updateTonicItem(index, { thumbnail: dataUrl })
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. TITHES & OFFERINGS EDITOR */}
          <TabsContent value="tithes" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Tithes & Offerings Section</CardTitle>
                  <CardDescription>Edit bank account details and section text.</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="to-visible">Section Visible</Label>
                  <Switch
                    id="to-visible"
                    checked={draft.tithesAndOfferings.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        tithesAndOfferings: { ...draft.tithesAndOfferings, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.tithesAndOfferings.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tithesAndOfferings: {
                            ...draft.tithesAndOfferings,
                            sectionTitle: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Recipient / Account Name</Label>
                    <Input
                      value={draft.tithesAndOfferings.recipient}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tithesAndOfferings: {
                            ...draft.tithesAndOfferings,
                            recipient: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Account Number</Label>
                    <Input
                      value={draft.tithesAndOfferings.accountNumber}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tithesAndOfferings: {
                            ...draft.tithesAndOfferings,
                            accountNumber: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Bank Name</Label>
                    <Input
                      value={draft.tithesAndOfferings.bankName}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tithesAndOfferings: {
                            ...draft.tithesAndOfferings,
                            bankName: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Section Subtitle / Description</Label>
                  <Textarea
                    rows={3}
                    value={draft.tithesAndOfferings.sectionSubtitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        tithesAndOfferings: {
                          ...draft.tithesAndOfferings,
                          sectionSubtitle: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 3. UPCOMING EVENTS EDITOR */}
          <TabsContent value="events" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Upcoming Events Section</CardTitle>
                  <CardDescription>Manage church events, dates, locations, and event thumbnails.</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="ue-visible">Section Visible</Label>
                  <Switch
                    id="ue-visible"
                    checked={draft.upcomingEvents.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        upcomingEvents: { ...draft.upcomingEvents, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.upcomingEvents.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          upcomingEvents: { ...draft.upcomingEvents, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Input
                      value={draft.upcomingEvents.sectionSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          upcomingEvents: {
                            ...draft.upcomingEvents,
                            sectionSubtitle: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <h3 className="font-semibold text-lg">Event Cards</h3>
                  <Button onClick={addEventItem} size="sm" className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Event
                  </Button>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {draft.upcomingEvents.items.map((event, index) => (
                    <Card key={event.id || index} className="overflow-hidden border">
                      <div className="relative h-44 bg-muted">
                        <img
                          src={event.image}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={() => removeEventItem(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <CardContent className="p-4 space-y-3">
                        <div className="space-y-1">
                          <Label>Event Title</Label>
                          <Input
                            value={event.title}
                            onChange={(e) => updateEventItem(index, { title: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label>Date</Label>
                            <Input
                              value={event.date}
                              onChange={(e) => updateEventItem(index, { date: e.target.value })}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Time</Label>
                            <Input
                              value={event.time}
                              onChange={(e) => updateEventItem(index, { time: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label>Location</Label>
                            <Input
                              value={event.location}
                              onChange={(e) => updateEventItem(index, { location: e.target.value })}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Category</Label>
                            <Input
                              value={event.category}
                              onChange={(e) => updateEventItem(index, { category: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between py-1">
                          <Label htmlFor={`rec-${index}`} className="text-xs">
                            Recurring Event Badge
                          </Label>
                          <Switch
                            id={`rec-${index}`}
                            checked={event.recurring}
                            onCheckedChange={(checked) =>
                              updateEventItem(index, { recurring: checked })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Description</Label>
                          <Textarea
                            rows={2}
                            value={event.description}
                            onChange={(e) =>
                              updateEventItem(index, { description: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Thumbnail URL or Upload</Label>
                          <Input
                            value={event.image}
                            onChange={(e) => updateEventItem(index, { image: e.target.value })}
                          />
                          <label className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Image File</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (dataUrl) =>
                                    updateEventItem(index, { image: dataUrl })
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 4. SPECIAL ANNOUNCEMENT EDITOR */}
          <TabsContent value="announcement" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Special Announcement Popup</CardTitle>
                  <CardDescription>
                    Edit the special announcement popup shown on landing page load.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="sa-visible">Popup Visible</Label>
                  <Switch
                    id="sa-visible"
                    checked={draft.specialAnnouncement.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        specialAnnouncement: {
                          ...draft.specialAnnouncement,
                          visible: checked,
                        },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-6 items-start">
                  <div className="space-y-3">
                    <Label>Announcement Thumbnail</Label>
                    <div className="h-48 rounded-xl overflow-hidden border bg-muted flex items-center justify-center">
                      {draft.specialAnnouncement.thumbnail ? (
                        <img
                          src={draft.specialAnnouncement.thumbnail}
                          alt="Announcement Thumbnail"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">No thumbnail set</span>
                      )}
                    </div>
                    <Input
                      placeholder="Image URL (or leave empty to hide thumbnail)"
                      value={draft.specialAnnouncement.thumbnail}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          specialAnnouncement: {
                            ...draft.specialAnnouncement,
                            thumbnail: e.target.value,
                          },
                        })
                      }
                    />
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image File</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(file, (dataUrl) =>
                              setDraft({
                                ...draft,
                                specialAnnouncement: {
                                  ...draft.specialAnnouncement,
                                  thumbnail: dataUrl,
                                },
                              })
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="md:col-span-2 space-y-4">
                    <div className="space-y-2">
                      <Label>Announcement Heading</Label>
                      <Input
                        value={draft.specialAnnouncement.title}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            specialAnnouncement: {
                              ...draft.specialAnnouncement,
                              title: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Announcement Message</Label>
                      <Textarea
                        rows={4}
                        value={draft.specialAnnouncement.description}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            specialAnnouncement: {
                              ...draft.specialAnnouncement,
                              description: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Primary Button Label</Label>
                        <Input
                          value={draft.specialAnnouncement.primaryButtonText}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              specialAnnouncement: {
                                ...draft.specialAnnouncement,
                                primaryButtonText: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Secondary Button Label</Label>
                        <Input
                          value={draft.specialAnnouncement.secondaryButtonText}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              specialAnnouncement: {
                                ...draft.specialAnnouncement,
                                secondaryButtonText: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Announcement Boxes Inside the Same Popup */}
                <div className="pt-6 border-t space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-lg">
                        Additional Announcement Boxes (Same Popup)
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Add extra announcement boxes that appear stacked inside the same scrollable announcement popup.
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={addExtraAnnouncement}
                      size="sm"
                      className="gap-2 w-full sm:w-auto"
                    >
                      <Plus className="w-4 h-4" />
                      Add Announcement Box
                    </Button>
                  </div>

                  {(!draft.specialAnnouncement.extraAnnouncements ||
                    draft.specialAnnouncement.extraAnnouncements.length === 0) && (
                    <div className="p-6 rounded-xl border border-dashed text-center text-sm text-muted-foreground">
                      No additional announcement boxes added yet. Click "Add Announcement Box" to add more announcements to the popup.
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-6">
                    {(draft.specialAnnouncement.extraAnnouncements || []).map(
                      (box, index) => (
                        <Card
                          key={box.id || index}
                          id={`admin-extra-ann-${box.id || index}`}
                          className="border overflow-hidden"
                        >
                          <CardHeader className="py-3 px-4 bg-muted/40 border-b flex flex-row items-center justify-between">
                            <span className="font-semibold text-sm">
                              Announcement Box #{index + 2}
                            </span>
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => removeExtraAnnouncement(index)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </CardHeader>
                          <CardContent className="p-4 space-y-3">
                            <div className="space-y-1.5">
                              <Label>Heading (Optional)</Label>
                              <Input
                                value={box.title}
                                placeholder="Announcement title"
                                onChange={(e) =>
                                  updateExtraAnnouncement(index, {
                                    title: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label>Announcement Message</Label>
                              <Textarea
                                rows={3}
                                value={box.description}
                                placeholder="Write announcement message..."
                                onChange={(e) =>
                                  updateExtraAnnouncement(index, {
                                    description: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label>Optional Thumbnail URL or Upload</Label>
                              {box.thumbnail && (
                                <div className="h-32 rounded-lg overflow-hidden border bg-muted mb-2">
                                  <img
                                    src={box.thumbnail}
                                    alt={box.title || "Extra announcement thumbnail"}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <Input
                                value={box.thumbnail || ""}
                                placeholder="Leave empty for text-only box, or paste URL"
                                onChange={(e) =>
                                  updateExtraAnnouncement(index, {
                                    thumbnail: e.target.value,
                                  })
                                }
                              />
                              <label className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload Image File</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleImageUpload(file, (dataUrl) =>
                                        updateExtraAnnouncement(index, {
                                          thumbnail: dataUrl,
                                        })
                                      );
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 5. CONTACT US EDITOR */}
          <TabsContent value="contact" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Contact Us Section</CardTitle>
                  <CardDescription>
                    Edit address, phone numbers, email addresses, service times, map details, and visit/prayer cards.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="cu-visible">Section Visible</Label>
                  <Switch
                    id="cu-visible"
                    checked={draft.contactUs.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        contactUs: { ...draft.contactUs, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.contactUs.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactUs: { ...draft.contactUs, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Input
                      value={draft.contactUs.sectionSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactUs: { ...draft.contactUs, sectionSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Contact Form Heading</Label>
                    <Input
                      value={draft.contactUs.formTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactUs: { ...draft.contactUs, formTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact Form Subtitle</Label>
                    <Input
                      value={draft.contactUs.formSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactUs: { ...draft.contactUs, formSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Contact Info Cards */}
                <div className="pt-4 border-t space-y-4">
                  <h3 className="font-semibold text-lg">Contact Info Cards</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {draft.contactUs.cards.map((card, index) => (
                      <Card key={card.id || index} className="border">
                        <CardContent className="p-4 space-y-3">
                          <div className="space-y-1.5">
                            <Label>Card Title</Label>
                            <Input
                              value={card.title}
                              onChange={(e) =>
                                updateContactCard(index, { title: e.target.value })
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Details (one line per entry)</Label>
                            <Textarea
                              rows={4}
                              value={card.details.join("\n")}
                              onChange={(e) =>
                                updateContactCard(index, {
                                  details: e.target.value.split("\n"),
                                })
                              }
                            />
                          </div>
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label>Button Label</Label>
                              <Input
                                value={card.actionLabel}
                                onChange={(e) =>
                                  updateContactCard(index, {
                                    actionLabel: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label>Button Link (Optional)</Label>
                              <Input
                                value={card.actionLink || ""}
                                placeholder="https://..., tel:..., mailto:..., or #events"
                                onChange={(e) =>
                                  updateContactCard(index, {
                                    actionLink: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Map Section Settings */}
                <div className="pt-4 border-t space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">Map / Find Us Card</h3>
                    <div className="flex items-center space-x-2">
                      <Label htmlFor="cu-map-visible">Show Map Card</Label>
                      <Switch
                        id="cu-map-visible"
                        checked={draft.contactUs.showMap}
                        onCheckedChange={(checked) =>
                          setDraft({
                            ...draft,
                            contactUs: { ...draft.contactUs, showMap: checked },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Map Title</Label>
                      <Input
                        value={draft.contactUs.mapTitle}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contactUs: { ...draft.contactUs, mapTitle: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Map Subtitle</Label>
                      <Input
                        value={draft.contactUs.mapSubtitle}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contactUs: { ...draft.contactUs, mapSubtitle: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Google Maps Embed URL (or iframe code)</Label>
                      <Input
                        value={draft.contactUs.mapEmbedUrl || ""}
                        placeholder="https://www.google.com/maps/embed?..."
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contactUs: {
                              ...draft.contactUs,
                              mapEmbedUrl: extractMapEmbedUrl(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Google Maps Directions URL</Label>
                      <Input
                        value={draft.contactUs.directionsUrl}
                        placeholder="https://maps.app.goo.gl/..."
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contactUs: { ...draft.contactUs, directionsUrl: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Visit & Prayer Cards */}
                <div className="pt-4 border-t grid md:grid-cols-2 gap-6">
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">First Visit Card</h4>
                      <div className="space-y-1.5">
                        <Label>Heading</Label>
                        <Input
                          value={draft.contactUs.firstVisitTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contactUs: {
                                ...draft.contactUs,
                                firstVisitTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Bullet Points (one per line)</Label>
                        <Textarea
                          rows={4}
                          value={draft.contactUs.firstVisitPoints.join("\n")}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contactUs: {
                                ...draft.contactUs,
                                firstVisitPoints: e.target.value.split("\n"),
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">Need Prayer Card</h4>
                      <div className="space-y-1.5">
                        <Label>Heading</Label>
                        <Input
                          value={draft.contactUs.needPrayerTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contactUs: {
                                ...draft.contactUs,
                                needPrayerTitle: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Description</Label>
                        <Textarea
                          rows={3}
                          value={draft.contactUs.needPrayerDescription}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contactUs: {
                                ...draft.contactUs,
                                needPrayerDescription: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>Prayer Line</Label>
                          <Input
                            value={draft.contactUs.prayerLine}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                contactUs: {
                                  ...draft.contactUs,
                                  prayerLine: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Prayer Email</Label>
                          <Input
                            value={draft.contactUs.prayerEmail}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                contactUs: {
                                  ...draft.contactUs,
                                  prayerEmail: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>In Person Availability</Label>
                        <Input
                          value={draft.contactUs.prayerInPerson}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contactUs: {
                                ...draft.contactUs,
                                prayerInPerson: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FOOTER EDITOR */}
          <TabsContent value="footer" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Footer Section</CardTitle>
                  <CardDescription>
                    Edit church info, footer contact details, social media links, service times bar, copyright, and scripture quote.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="ft-visible">Footer Visible</Label>
                  <Switch
                    id="ft-visible"
                    checked={draft.footer.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        footer: { ...draft.footer, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Brand & Contact */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">Brand & Bio</h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>Brand Title</Label>
                          <Input
                            value={draft.footer.brandTitle}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, brandTitle: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Brand Subtitle</Label>
                          <Input
                            value={draft.footer.brandSubtitle}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, brandSubtitle: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Footer Description</Label>
                        <Textarea
                          rows={3}
                          value={draft.footer.description}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: { ...draft.footer, description: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Address</Label>
                        <Input
                          value={draft.footer.address}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: { ...draft.footer, address: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>Phone</Label>
                          <Input
                            value={draft.footer.phone}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, phone: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Email</Label>
                          <Input
                            value={draft.footer.email}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, email: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Newsletter & Socials */}
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">Newsletter & Social Links</h4>
                      <div className="space-y-1.5">
                        <Label>Newsletter Heading</Label>
                        <Input
                          value={draft.footer.newsletterTitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: { ...draft.footer, newsletterTitle: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Newsletter Description</Label>
                        <Textarea
                          rows={2}
                          value={draft.footer.newsletterDescription}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: {
                                ...draft.footer,
                                newsletterDescription: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>YouTube URL</Label>
                          <Input
                            value={draft.footer.youtubeUrl}
                            placeholder="https://youtube.com/..."
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, youtubeUrl: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Facebook URL</Label>
                          <Input
                            value={draft.footer.facebookUrl}
                            placeholder="https://facebook.com/..."
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, facebookUrl: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Twitter / X URL</Label>
                          <Input
                            value={draft.footer.twitterUrl}
                            placeholder="https://x.com/..."
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, twitterUrl: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Instagram URL</Label>
                          <Input
                            value={draft.footer.instagramUrl}
                            placeholder="https://instagram.com/..."
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, instagramUrl: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Service Times Bar & Bottom Bar */}
                <div className="grid md:grid-cols-2 gap-6 pt-4 border-t">
                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">Worship & Service Times Bar</h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>Bar Heading</Label>
                          <Input
                            value={draft.footer.worshipTitle}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, worshipTitle: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Button Label</Label>
                          <Input
                            value={draft.footer.visitButtonText}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                footer: { ...draft.footer, visitButtonText: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Service Times (one per line)</Label>
                        <Textarea
                          rows={3}
                          value={draft.footer.serviceTimes.join("\n")}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: {
                                ...draft.footer,
                                serviceTimes: e.target.value.split("\n"),
                              },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border">
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-semibold">Bottom Bar & Scripture</h4>
                      <div className="space-y-1.5">
                        <Label>Copyright Text (year updates automatically)</Label>
                        <Input
                          value={draft.footer.copyrightText}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: { ...draft.footer, copyrightText: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Scripture Quote</Label>
                        <Textarea
                          rows={3}
                          value={draft.footer.scriptureQuote}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              footer: { ...draft.footer, scriptureQuote: e.target.value },
                            })
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BLOG EDITOR */}
          <TabsContent value="blog" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>Blog &amp; Special Signature Settings</CardTitle>
                  <CardDescription>
                    Manage the Blog section title, subtitle, and the special signature displayed under every blog post and share link.
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="blog-visible">Section Visible</Label>
                  <Switch
                    id="blog-visible"
                    checked={draft.blog.visible}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        blog: { ...draft.blog, visible: checked },
                      })
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input
                      value={draft.blog.sectionTitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          blog: { ...draft.blog, sectionTitle: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5 text-primary" />
                      Special Signature (Shown under every post)
                    </Label>
                    <Input
                      value={draft.blog.defaultSignature}
                      placeholder="Rev Michael Chuzie"
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          blog: { ...draft.blog, defaultSignature: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Section Subtitle</Label>
                  <Input
                    value={draft.blog.sectionSubtitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        blog: { ...draft.blog, sectionSubtitle: e.target.value },
                      })
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {/* Separate Section: Daily Devotion Post */}
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-muted/50 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Separate Section • Daily Devotion Post
                </span>
              </div>
            </div>

            <Card className="border-primary/30 overflow-hidden">
              <CardHeader className="bg-primary/5 border-b border-primary/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <CardTitle>Daily Devotion Post</CardTitle>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary">
                      Portrait Devotions
                    </span>
                  </div>
                  <CardDescription>
                    Separate from regular blog articles. Manage portrait Daily Devotion posters displayed in the Blog section on the landing page.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  onClick={addTonicPost}
                  size="sm"
                  className="btn-primary gap-1.5 w-full sm:w-auto"
                >
                  <Plus className="w-4 h-4" />
                  Add Devotion Post
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-2 max-w-md">
                  <Label>Daily Devotion Subheading</Label>
                  <Input
                    value={draft.morningTonic.postsHeading || ""}
                    placeholder="Daily Devotion Post"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        morningTonic: { ...draft.morningTonic, postsHeading: e.target.value },
                      })
                    }
                  />
                </div>

                {(!draft.morningTonic.posts || draft.morningTonic.posts.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-6 rounded-xl border border-dashed">
                    No Daily Devotion posts yet. Click "Add Devotion Post" to add a portrait devotion poster.
                  </p>
                )}

                <div className="grid md:grid-cols-3 gap-6">
                  {(draft.morningTonic.posts || []).map((post, index) => (
                    <Card
                      key={post.id || index}
                      id={`admin-tonic-post-${post.id || index}`}
                      className="overflow-hidden border"
                    >
                      <div className="relative aspect-[4/5] bg-muted">
                        <img
                          src={post.image}
                          alt={post.title || "Daily Devotion Post"}
                          className="w-full h-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={() => removeTonicPost(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <CardContent className="p-4 space-y-3">
                        <div className="space-y-1.5">
                          <Label>Date</Label>
                          <div className="flex gap-2">
                            <Input
                              value={post.date || ""}
                              placeholder="e.g. November 10, 2026"
                              onChange={(e) => updateTonicPost(index, { date: e.target.value })}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateTonicPost(index, { date: getFormattedToday() })
                              }
                            >
                              Today
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Post Title (Optional)</Label>
                          <Input
                            value={post.title}
                            onChange={(e) => updateTonicPost(index, { title: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Caption / Description (Optional)</Label>
                          <Textarea
                            value={post.description}
                            onChange={(e) =>
                              updateTonicPost(index, { description: e.target.value })
                            }
                            rows={2}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Portrait Image URL or Upload</Label>
                          <Input
                            value={post.image}
                            placeholder="/morning-tonic-post.jpg or https://..."
                            onChange={(e) => updateTonicPost(index, { image: e.target.value })}
                          />
                          <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer hover:underline">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Portrait Image</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (dataUrl) =>
                                    updateTonicPost(index, { image: dataUrl })
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Blog Posts Section */}
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-muted/50 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Blog Posts
                </span>
              </div>
            </div>

            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    <CardTitle>Blog Posts</CardTitle>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border">
                      Blog Articles
                    </span>
                  </div>
                  <CardDescription>
                    Add, update, or remove blog posts with thumbnail, date, timestamp, and optional signature override. Up to 3 most recent posts appear on the landing page; all posts appear on the full Blog page.
                  </CardDescription>
                </div>
                <Button onClick={addBlogPost} className="btn-primary gap-1.5 w-full sm:w-auto">
                  <Plus className="w-4 h-4" />
                  Add Blog Post
                </Button>
              </CardHeader>
              <CardContent className="space-y-6">
                {(!draft.blog.items || draft.blog.items.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    No blog posts yet. Click "Add Blog Post" to publish your first update.
                  </p>
                )}
                {(draft.blog.items || []).map((post, index) => (
                  <Card
                    key={post.id || index}
                    id={`admin-blog-post-${post.id}`}
                    className="border-primary/20 bg-muted/20"
                  >
                    <CardContent className="p-4 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary">
                          Blog Post #{index + 1}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeBlogPost(index)}
                          className="text-destructive hover:text-destructive gap-1"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </Button>
                      </div>

                      <div className="grid md:grid-cols-3 gap-6">
                        {/* Thumbnail Column */}
                        <div className="space-y-3">
                          <Label>Thumbnail Preview</Label>
                          <div className="aspect-video rounded-xl overflow-hidden border bg-background">
                            <img
                              src={post.thumbnail || "/Supernatural cloud.jpg"}
                              alt={post.title || `Blog post ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Thumbnail URL</Label>
                            <Input
                              value={post.thumbnail}
                              placeholder="/Supernatural cloud.jpg or https://..."
                              onChange={(e) =>
                                updateBlogPost(index, { thumbnail: e.target.value })
                              }
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor={`blog-thumb-upload-${post.id}`}
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-md border bg-background hover:bg-muted text-xs font-medium cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Upload Thumbnail Image
                            </Label>
                            <input
                              id={`blog-thumb-upload-${post.id}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (dataUrl) =>
                                    updateBlogPost(index, { thumbnail: dataUrl })
                                  );
                                }
                              }}
                            />
                          </div>
                        </div>

                        {/* Content & Metadata Column */}
                        <div className="md:col-span-2 space-y-4">
                          <div className="space-y-1.5">
                            <Label>Post Title</Label>
                            <Input
                              value={post.title}
                              onChange={(e) =>
                                updateBlogPost(index, { title: e.target.value })
                              }
                            />
                          </div>

                          <div className="grid sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-primary" />
                                Date
                              </Label>
                              <Input
                                value={post.date}
                                placeholder="November 11, 2026"
                                onChange={(e) =>
                                  updateBlogPost(index, { date: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-primary" />
                                Timestamp
                              </Label>
                              <Input
                                value={post.timestamp}
                                placeholder="9:00 AM"
                                onChange={(e) =>
                                  updateBlogPost(index, { timestamp: e.target.value })
                                }
                              />
                            </div>
                          </div>

                          <div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="gap-1.5 text-xs"
                              onClick={() => {
                                updateBlogPost(index, {
                                  date: getFormattedToday(),
                                  timestamp: getFormattedCurrentTime(),
                                });
                                toast.success("Updated post date & timestamp to now!");
                              }}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              Stamp Current Date &amp; Time
                            </Button>
                          </div>

                          <div className="space-y-1.5">
                            <Label>Blog Content</Label>
                            <Textarea
                              rows={6}
                              value={post.content}
                              onChange={(e) =>
                                updateBlogPost(index, { content: e.target.value })
                              }
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label className="flex items-center gap-1.5">
                              <PenTool className="w-3.5 h-3.5 text-primary" />
                              Custom Signature Override (Optional)
                            </Label>
                            <Input
                              value={post.signature ?? ""}
                              placeholder={`Leave blank to use default: "${draft.blog.defaultSignature || "Rev Michael Chuzie"}"`}
                              onChange={(e) =>
                                updateBlogPost(index, { signature: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 6. SETTINGS / PASSWORD CHANGE */}
          <TabsContent value="settings" className="space-y-6">
            <Card className="max-w-xl">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                  <CardTitle>Security & Password Settings</CardTitle>
                </div>
                <CardDescription>
                  Update your administrator password. You must verify your former password before setting a new one.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="former-password">Former Password</Label>
                    <Input
                      id="former-password"
                      type="password"
                      placeholder="Enter your former password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                    <Input
                      id="confirm-new-password"
                      type="password"
                      placeholder="Re-enter new password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" className="btn-primary py-2.5 px-6 text-base">
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Confirmation Dialog for Save Changes */}
      <AlertDialog open={confirmSaveOpen} onOpenChange={setConfirmSaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Save Changes</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to save and publish your changes? All updates will immediately take effect on the website.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              onClick={handleConfirmSave}
              disabled={isSaving}
              className="bg-primary text-primary-foreground hover:bg-primary-glow"
            >
              {isSaving ? "Saving..." : "Confirm & Save"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Admin;
