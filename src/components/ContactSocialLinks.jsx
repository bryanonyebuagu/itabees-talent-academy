import { FacebookIcon, InstagramIcon, TikTokIcon } from "./SocialIcons";
import { socialLinks } from "../data/socialLinks";

export default function ContactSocialLinks() {
  return <nav className="contact-social-links" aria-label="Connect with ItaBEES on social media"><a href={socialLinks.instagram} target="_blank" rel="noreferrer"><InstagramIcon />Instagram</a><a href={socialLinks.tiktok} target="_blank" rel="noreferrer"><TikTokIcon />TikTok</a><a href={socialLinks.facebook} target="_blank" rel="noreferrer"><FacebookIcon />Facebook</a></nav>;
}
