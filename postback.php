<?php
/**
 * CashBlitz postback relay (OPTIONAL but recommended)
 * ---------------------------------------------------
 * Why: Google Apps Script answers postbacks with a redirect (HTTP 302). Some offerwalls
 * don't follow redirects and mark the postback as "failed" (the credit still happens, but
 * they may keep retrying). Apps Script also can't see the caller's IP address.
 * This file runs on your normal PHP web host (cPanel etc.), checks the caller's IP if you
 * want, forwards the postback to Apps Script, and replies with a clean HTTP 200.
 *
 * Setup:
 *  1. Put your Apps Script Web App URL below.
 *  2. Upload this file next to index.html.
 *  3. Admin panel → Site Settings → postbackBaseUrl = https://YOURSITE.com/postback.php
 *     (every offerwall's Postback URL in the admin panel then points here).
 */

$APPS_SCRIPT_URL = 'https://script.google.com/macros/s/PASTE_YOUR_DEPLOYMENT_ID/exec';

// Optional IP whitelist, per offerwall ID (the "wall=" value). Empty list = allow any IP.
// Only add IPs that the network itself publishes in its documentation.
$ALLOWED_IPS = array(
    'timewall' => array(),
    'lootably' => array(),
    'adgate'   => array('52.42.57.125', '54.186.70.83', '52.39.181.185', '54.190.14.75', '52.11.36.128', '54.191.9.88', '3.21.111.51', '3.135.140.42', '3.133.245.65'),
);

header('Content-Type: text/plain; charset=utf-8');
$wall = isset($_GET['wall']) ? $_GET['wall'] : '';
$ip = $_SERVER['REMOTE_ADDR']; // behind Cloudflare? use $_SERVER['HTTP_CF_CONNECTING_IP'] instead

if (!empty($ALLOWED_IPS[$wall]) && !in_array($ip, $ALLOWED_IPS[$wall], true)) {
    http_response_code(403);
    echo 'ERROR ip ' . $ip . ' not allowed';
    exit;
}

$params = $_GET;
$params['action'] = 'postback'; // this relay only ever forwards postbacks
$url = $APPS_SCRIPT_URL . '?' . http_build_query($params);

$ch = curl_init($url);
curl_setopt_array($ch, array(
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,   // follow Google's redirect to get the real answer
    CURLOPT_MAXREDIRS => 5,
    CURLOPT_TIMEOUT => 40,
));
$body = curl_exec($ch);
$error = curl_error($ch);
curl_close($ch);

if ($body === false) {
    http_response_code(502);            // network will retry later
    echo 'ERROR relay could not reach Apps Script: ' . $error;
    exit;
}
$body = trim($body);
if (strpos($body, 'ERROR') === 0) {
    http_response_code(400);            // shows up as failed in the network's postback log
}
echo $body;
