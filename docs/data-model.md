<div dir="rtl">

# نموذج البيانات

مستنتج من قاعدة البيانات المحلية في تطبيق أندرويد. قاعدة بيانات الخادم قد تختلف. تنبيه: ما يسميه النظام `country` أو `state` هو **المحافظة**، و`village` هو **الحي**.

</div>

| Entity | Main fields |
|---|---|
| users | id, username, email, phone, gender, cityId, image, rateAvg, rateCount, joinDate, connectionStatus |
| ads | id, name, description, price, negotiation, ownerId, categoryId, subCategoryId, state, city, village, address, streetName, lat, lng, phone, whats, hidePhone, facebook, instagram, snapchat, views, rating, commentsCount, favoritesCount, status, date |
| covers | adId, image |
| categories / subcategories | id, name, icon, categoryId |
| states → cities → villages | id, name, parent id |
| comments / replies | id, adId, userId, content, date, commentId (replies) |
| userRates | id, userId, rate, content, date |
| chats / messages | receiverId, lastMsg / senderId, receiverId, message, isReceived, isSeen, date |
| notifications | id, type, adId, userId, message, isRead, date |
| sliders | id, image, description, link |
