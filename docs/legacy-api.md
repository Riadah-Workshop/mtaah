<div dir="rtl">

# واجهة API القديمة

مستخرجة من آخر نسخة أندرويد متوفرة (7 مايو 2021). القاعدة: `https://mtaah.com/api/`، وكل الطلبات `POST` بصيغة JSON. الرد المعتاد فيه `status` و`content`. الحقول أدناه هي ما يرسله التطبيق، وقد يقبل الخادم غيرها. لم تُستدعَ الواجهة أثناء التوثيق.

يُرسل `api_token` داخل جسم الطلب في معظم المسارات.

</div>

| Endpoint | Fields sent (besides `api_token`) |
|---|---|
| `login` | `email`, `password`, `device_token`, `device_type` |
| `login/social` | `email`, `name`, `device_token`, `device_type` |
| `register` | `name`, `email`, `phone`, `password`, `password_confirmation`, `gender`, `city`, `device_token`, `device_type` |
| `confirm_user` | `code` |
| `mail-resend` | none |
| `forget_password` | `email` |
| `logout/social` | `user_id`, `device_token`, `device_type` |
| `profileedit` | one of `name`, `email`, `phone`, `image` |
| `changePassword` | `current-password`, `password`, `password_confirmation` |
| `home` | `id` (optional) |
| `view_ad` | `ad_id` |
| `new_ads`, `update_ad` | `ad_id` (update), `name`, `description`, `price`, `negotiation`, `images`, `address`, `lat`, `lng`, `phone`, `whats`, `hide_phone`, `user_name`, `email`, `category_id`, `sub_category_id`, `country_id`, `city_id`, `village_id`, `locale` |
| `ad/add-image` | `ad_id`, `image` (Base64) |
| `ad/delete-image` | `ad_id`, `urls` |
| `delete_ad` | `ad_id` |
| `adview/create` | `ad_id`, `user_id` or `device_id` (no `api_token`) |
| `ad_favourite`, `rate_ad`, `report_ad` | `ad_id`, plus `rate` for `rate_ad` and `report` for `report_ad` |
| `add_comment` | `ad_id`, `comment`, `parent_id` (replies) |
| `search` | `name`, `category_id`, `sub_category_id`, `country_id`, `city_id`, `village_id` |
| `ads_by_sub_category` | `sub_category_id` |
| `ads_by_country` | `country_id` |
| `MyAds/{userId}`, `favourites` | none |
| `userAds` | `id` |
| `user/info` | `user_id` |
| `userRate/create` | `user_id`, `rate`, `comment` |
| `send_message` | `receiver_id`, `message` |
| `rooms`, `messages`, `read_msg`, `seen_msg` | `friend_id`, `msg_id`, `message_id` as applicable |
| `notifications`, `read_notifications`, `notif_msg_count` | none |
| `user/online` | `online` |
| `categories_with_sub_categories`, `countries`, `cities`, `blocked_ads`, `treaty_of_use`, `contact` | reference data and contact form |
