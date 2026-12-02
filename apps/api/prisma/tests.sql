-- VIBE schema smoke tests. Each block must behave as commented.
\set ON_ERROR_STOP 0
\echo '1. full-text search finds "window" (expect cafe-cup-glance)'
SELECT slug FROM content_items WHERE search_vector @@ plainto_tsquery('simple','window');
\echo '2. trigram (fuzzy) title search 'Cup window' — expect cafe-cup-glance'
SELECT slug, similarity(title,'Cup window') s FROM content_items WHERE title % 'Cup window' ORDER BY s DESC LIMIT 3;
\echo '3. published feed uses partial index (EXPLAIN)'
SET enable_seqscan = off;
EXPLAIN (COSTS OFF) SELECT id FROM content_items WHERE status='published' AND type='pose' ORDER BY published_at DESC, id LIMIT 20;
RESET enable_seqscan;
\echo '4. uppercase email must FAIL'
INSERT INTO users (id,email,age_confirmed_at,terms_accepted_at,terms_version,updated_at) VALUES (gen_random_uuid(),'Ani@Example.com',now(),now(),'1.0',now());
\echo '5. lowercase email must succeed'
INSERT INTO users (id,email,age_confirmed_at,terms_accepted_at,terms_version,updated_at) VALUES ('00000000-0000-0000-0000-000000000001','ani@example.com',now(),now(),'1.0',now());
\echo '6. duplicate email must FAIL'
INSERT INTO users (id,email,age_confirmed_at,terms_accepted_at,terms_version,updated_at) VALUES (gen_random_uuid(),'ani@example.com',now(),now(),'1.0',now());
\echo '7. published without published_at must FAIL'
UPDATE content_items SET published_at = NULL WHERE slug='cafe-cup-glance';
\echo '8. bad slug must FAIL'
UPDATE content_items SET slug='Bad Slug' WHERE slug='cafe-cup-glance';
\echo '9. 9th reel shot must FAIL'
INSERT INTO reel_shots (id,reel_id,position,description,duration_sec) SELECT gen_random_uuid(), content_id, 9, 'x', 2 FROM reel_details LIMIT 1;
\echo '10. oversize media (11 MB) must FAIL'
INSERT INTO media_assets (id,storage_key,mime_type,size_bytes,source,license) VALUES (gen_random_uuid(),'x.webp','image/webp',11534336,'t','t');
\echo '11. save + duplicate save (second must FAIL)'
INSERT INTO saved_items (user_id,content_id) SELECT '00000000-0000-0000-0000-000000000001', id FROM content_items WHERE slug='cafe-cup-glance';
INSERT INTO saved_items (user_id,content_id) SELECT '00000000-0000-0000-0000-000000000001', id FROM content_items WHERE slug='cafe-cup-glance';
\echo '12. delete user cascades saves (expect 0)'
DELETE FROM users WHERE id='00000000-0000-0000-0000-000000000001';
SELECT count(*) AS saves_left FROM saved_items;
\echo '13. self-relation must FAIL'
INSERT INTO content_relations (from_id,to_id) SELECT id,id FROM content_items LIMIT 1;
\echo '14. deleting a category in use must FAIL (Restrict)'
DELETE FROM categories WHERE slug='seated';
\echo '15. reel totals equal sum of shots (expect all true)'
SELECT r.total_duration_sec = sum(s.duration_sec) AS ok FROM reel_details r JOIN reel_shots s ON s.reel_id=r.content_id GROUP BY r.content_id, r.total_duration_sec;
